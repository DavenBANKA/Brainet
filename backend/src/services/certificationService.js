// Service pour gÉ©rer la gÉ©nÉ©ration et la dÉ©livrance des certificats
import { supabase } from '../config/supabase.js';
import { isPostgresConfigured, pgPool } from '../config/postgres.js';

export const certificationService = {
  // Calculer la note finale et gÉ©nÉ©rer le certificat si rÉ©ussi
  async calculateFinalGradeAndGenerateCertificate(enrollmentId) {
    try {
      // RÉ©cupÉ©rer l'inscription et les infos de l'É©tudiant
      let enrollment = null;
      if (isPostgresConfigured() && pgPool) {
        try {
          const { rows } = await pgPool.query(
            `SELECT e.*,
                    json_build_object('name', COALESCE(s.name, CONCAT(s.first_name, ' ', s.last_name))) AS students,
                    json_build_object('title', c.title) AS courses
             FROM enrollments e
             LEFT JOIN students s ON s.id = e.student_id
             LEFT JOIN courses c ON c.id = e.course_id
             WHERE e.id = $1
             LIMIT 1`,
            [enrollmentId]
          );
          enrollment = rows[0] || null;
        } catch (pgError) {
          console.warn('PG certification enrollment fetch failed:', pgError.message);
        }
      }
      if (!enrollment) {
        const { data, error: enrollError } = await supabase
          .from('enrollments')
          .select(`
            *,
            students(name),
            courses(title)
          `)
          .eq('id', enrollmentId)
          .single();

        if (enrollError) throw enrollError;
        enrollment = data;
      }

      // RÉ©cupÉ©rer tous les rÉ©sultats d'É©valuations hebdomadaires
      let weeklyEvals = null;
      if (isPostgresConfigured() && pgPool) {
        try {
          const { rows } = await pgPool.query(
            `SELECT percentage
             FROM evaluation_results
             WHERE enrollment_id = $1 AND evaluation_type = 'weekly'
             ORDER BY day_number ASC`,
            [enrollmentId]
          );
          weeklyEvals = rows;
        } catch (pgError) {
          console.warn('PG certification weekly evals failed:', pgError.message);
        }
      }
      if (!weeklyEvals) {
        const { data, error: evalsError } = await supabase
          .from('evaluation_results')
          .select('percentage')
          .eq('enrollment_id', enrollmentId)
          .eq('evaluation_type', 'weekly')
          .order('day_number', { ascending: true });

        if (evalsError) throw evalsError;
        weeklyEvals = data;
      }

      // RÉ©cupÉ©rer le rÉ©sultat de l'examen final
      let finalExam = null;
      if (isPostgresConfigured() && pgPool) {
        try {
          const { rows } = await pgPool.query(
            `SELECT percentage
             FROM evaluation_results
             WHERE enrollment_id = $1 AND evaluation_type = 'final'
             LIMIT 1`,
            [enrollmentId]
          );
          finalExam = rows[0] || null;
        } catch (pgError) {
          console.warn('PG certification final exam failed:', pgError.message);
        }
      }
      if (!finalExam) {
        const { data, error: examError } = await supabase
          .from('evaluation_results')
          .select('percentage')
          .eq('enrollment_id', enrollmentId)
          .eq('evaluation_type', 'final')
          .single();

        if (examError) throw examError;
        finalExam = data;
      }

      // Calculer la moyenne des É©valuations hebdomadaires
      const evaluationsAverage = weeklyEvals.length > 0
        ? weeklyEvals.reduce((sum, evaluation) => sum + parseFloat(evaluation.percentage), 0) / weeklyEvals.length
        : 0;

      const examScore = parseFloat(finalExam.percentage);

      // Calculer la note finale : 60% examen + 40% É©valuations
      const finalGrade = (examScore * 0.6) + (evaluationsAverage * 0.4);

      console.log(`ðŸ“Š Note finale calculÉ©e pour ${enrollment.students.name}:`);
      console.log(`   - Examen final: ${examScore.toFixed(2)}% (60%)`);
      console.log(`   - Moyenne É©valuations: ${evaluationsAverage.toFixed(2)}% (40%)`);
      console.log(`   - Note finale: ${finalGrade.toFixed(2)}%`);

      // Si la note finale est >= 60%, gÉ©nÉ©rer le certificat
      if (finalGrade >= 60) {
        const certificate = await this.generateCertificate(
          enrollmentId,
          enrollment.students.name,
          enrollment.courses.title,
          finalGrade,
          examScore,
          evaluationsAverage
        );

        // Marquer le cours comme complÉ©tÉ© avec certificat
        if (isPostgresConfigured() && pgPool) {
          try {
            await pgPool.query(
              `UPDATE enrollments SET status = 'completed', completed_at = NOW() WHERE id = $1`,
              [enrollmentId]
            );
          } catch (pgError) {
            console.warn('PG certification enrollment update failed:', pgError.message);
            await supabase
              .from('enrollments')
              .update({
                status: 'completed',
                completed_at: new Date().toISOString()
              })
              .eq('id', enrollmentId);
          }
        } else {
          await supabase
            .from('enrollments')
            .update({
              status: 'completed',
              completed_at: new Date().toISOString()
            })
            .eq('id', enrollmentId);
        }

        return {
          passed: true,
          finalGrade: finalGrade.toFixed(2),
          examScore: examScore.toFixed(2),
          evaluationsAverage: evaluationsAverage.toFixed(2),
          certificate: certificate
        };
      } else {
        return {
          passed: false,
          finalGrade: finalGrade.toFixed(2),
          examScore: examScore.toFixed(2),
          evaluationsAverage: evaluationsAverage.toFixed(2),
          message: 'Note finale insuffisante. Minimum requis: 60%'
        };
      }
    } catch (error) {
      console.error('Erreur calcul note finale:', error);
      throw error;
    }
  },

  // GÉ©nÉ©rer un certificat
  async generateCertificate(enrollmentId, studentName, courseName, finalGrade, examScore, evaluationsAverage) {
    try {
      // GÉ©nÉ©rer un numÉ©ro de certificat unique
      const year = new Date().getFullYear();
      const random = Math.floor(Math.random() * 99999).toString().padStart(5, '0');
      const certificateNumber = `Brainet-${year}-${random}`;

      let certificate = null;
      if (isPostgresConfigured() && pgPool) {
        try {
          const { rows } = await pgPool.query(
            `INSERT INTO certificates
             (enrollment_id, student_name, course_name, final_grade, exam_score, evaluations_average, certificate_number, issued_at)
             VALUES ($1, $2, $3, $4, $5, $6, $7, NOW())
             RETURNING *`,
            [
              enrollmentId,
              studentName,
              courseName,
              finalGrade,
              examScore,
              evaluationsAverage,
              certificateNumber
            ]
          );
          certificate = rows[0];
        } catch (pgError) {
          console.warn('PG generateCertificate failed:', pgError.message);
        }
      }
      if (!certificate) {
        const { data, error } = await supabase
          .from('certificates')
          .insert({
            enrollment_id: enrollmentId,
            student_name: studentName,
            course_name: courseName,
            final_grade: finalGrade,
            exam_score: examScore,
            evaluations_average: evaluationsAverage,
            certificate_number: certificateNumber,
            issued_at: new Date().toISOString()
          })
          .select()
          .single();

        if (error) throw error;
        certificate = data;
      }

      console.log(`ðŸŽ“ Certificat gÉ©nÉ©rÉ©: ${certificateNumber} pour ${studentName}`);
      return certificate;
    } catch (error) {
      console.error('Erreur gÉ©nÉ©ration certificat:', error);
      throw error;
    }
  },

  // RÉ©cupÉ©rer un certificat par enrollment_id
  async getCertificateByEnrollment(enrollmentId) {
    if (isPostgresConfigured() && pgPool) {
      try {
        const { rows } = await pgPool.query(
          `SELECT * FROM certificates WHERE enrollment_id = $1 LIMIT 1`,
          [enrollmentId]
        );
        return rows[0] || null;
      } catch (pgError) {
        console.warn('PG getCertificateByEnrollment failed:', pgError.message);
      }
    }

    const { data, error } = await supabase
      .from('certificates')
      .select('*')
      .eq('enrollment_id', enrollmentId)
      .single();

    if (error) {
      if (error.code === 'PGRST116') {
        return null; // Pas de certificat trouvÉ©
      }
      throw error;
    }

    return data;
  },

  // RÉ©cupÉ©rer un certificat par son numÉ©ro
  async getCertificateByNumber(certificateNumber) {
    if (isPostgresConfigured() && pgPool) {
      try {
        const { rows } = await pgPool.query(
          `SELECT * FROM certificates WHERE certificate_number = $1 LIMIT 1`,
          [certificateNumber]
        );
        return rows[0] || null;
      } catch (pgError) {
        console.warn('PG getCertificateByNumber failed:', pgError.message);
      }
    }

    const { data, error } = await supabase
      .from('certificates')
      .select('*')
      .eq('certificate_number', certificateNumber)
      .single();

    if (error) throw error;
    return data;
  },

  // VÉ©rifier si un É©tudiant a un certificat
  async hasCertificate(enrollmentId) {
    const certificate = await this.getCertificateByEnrollment(enrollmentId);
    return certificate !== null;
  }
};

