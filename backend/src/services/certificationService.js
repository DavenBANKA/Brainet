// Service pour gÉ©rer la gÉ©nÉ©ration et la dÉ©livrance des certificats
import { isPostgresConfigured, pgPool } from '../config/postgres.js';

export const certificationService = {
  // Calculer la note finale et gÉ©nÉ©rer le certificat si rÉ©ussi
  async calculateFinalGradeAndGenerateCertificate(enrollmentId) {
    try {
      if (!isPostgresConfigured() || !pgPool) {
        throw new Error('PostgreSQL not configured');
      }

      // RÉ©cupÉ©rer l'inscription et les infos de l'É©tudiant
      const { rows: enrollmentRows } = await pgPool.query(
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
      const enrollment = enrollmentRows[0] || null;
      if (!enrollment) throw new Error('Inscription introuvable');

      // RÉ©cupÉ©rer tous les rÉ©sultats d'É©valuations hebdomadaires
      const { rows: weeklyEvals } = await pgPool.query(
        `SELECT percentage
         FROM evaluation_results
         WHERE enrollment_id = $1 AND evaluation_type = 'weekly'
         ORDER BY day_number ASC`,
        [enrollmentId]
      );

      // RÉ©cupÉ©rer le rÉ©sultat de l'examen final
      const { rows: finalExamRows } = await pgPool.query(
        `SELECT percentage
         FROM evaluation_results
         WHERE enrollment_id = $1 AND evaluation_type = 'final'
         LIMIT 1`,
        [enrollmentId]
      );
      const finalExam = finalExamRows[0] || null;
      if (!finalExam) throw new Error('Examen final introuvable');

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
        await pgPool.query(
          `UPDATE enrollments SET status = 'completed', completed_at = NOW() WHERE id = $1`,
          [enrollmentId]
        );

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
      if (!isPostgresConfigured() || !pgPool) {
        throw new Error('PostgreSQL not configured');
      }

      // GÉ©nÉ©rer un numÉ©ro de certificat unique
      const year = new Date().getFullYear();
      const random = Math.floor(Math.random() * 99999).toString().padStart(5, '0');
      const certificateNumber = `Brainet-${year}-${random}`;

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
      const certificate = rows[0];

      console.log(`ðŸŽ“ Certificat gÉ©nÉ©rÉ©: ${certificateNumber} pour ${studentName}`);
      return certificate;
    } catch (error) {
      console.error('Erreur gÉ©nÉ©ration certificat:', error);
      throw error;
    }
  },

  // RÉ©cupÉ©rer un certificat par enrollment_id
  async getCertificateByEnrollment(enrollmentId) {
    if (!isPostgresConfigured() || !pgPool) {
      throw new Error('PostgreSQL not configured');
    }

    const { rows } = await pgPool.query(
      `SELECT * FROM certificates WHERE enrollment_id = $1 LIMIT 1`,
      [enrollmentId]
    );
    return rows[0] || null;
  },

  // RÉ©cupÉ©rer un certificat par son numÉ©ro
  async getCertificateByNumber(certificateNumber) {
    if (!isPostgresConfigured() || !pgPool) {
      throw new Error('PostgreSQL not configured');
    }

    const { rows } = await pgPool.query(
      `SELECT * FROM certificates WHERE certificate_number = $1 LIMIT 1`,
      [certificateNumber]
    );
    return rows[0] || null;
  },

  // VÉ©rifier si un É©tudiant a un certificat
  async hasCertificate(enrollmentId) {
    const certificate = await this.getCertificateByEnrollment(enrollmentId);
    return certificate !== null;
  }
};

