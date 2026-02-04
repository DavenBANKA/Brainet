// Service pour gÉ©rer la gÉ©nÉ©ration et la dÉ©livrance des certificats
import { supabase } from '../config/supabase.js';

export const certificationService = {
  // Calculer la note finale et gÉ©nÉ©rer le certificat si rÉ©ussi
  async calculateFinalGradeAndGenerateCertificate(enrollmentId) {
    try {
      // RÉ©cupÉ©rer l'inscription et les infos de l'É©tudiant
      const { data: enrollment, error: enrollError } = await supabase
        .from('enrollments')
        .select(`
          *,
          students(name),
          courses(title)
        `)
        .eq('id', enrollmentId)
        .single();

      if (enrollError) throw enrollError;

      // RÉ©cupÉ©rer tous les rÉ©sultats d'É©valuations hebdomadaires
      const { data: weeklyEvals, error: evalsError } = await supabase
        .from('evaluation_results')
        .select('percentage')
        .eq('enrollment_id', enrollmentId)
        .eq('evaluation_type', 'weekly')
        .order('day_number', { ascending: true });

      if (evalsError) throw evalsError;

      // RÉ©cupÉ©rer le rÉ©sultat de l'examen final
      const { data: finalExam, error: examError } = await supabase
        .from('evaluation_results')
        .select('percentage')
        .eq('enrollment_id', enrollmentId)
        .eq('evaluation_type', 'final')
        .single();

      if (examError) throw examError;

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
        await supabase
          .from('enrollments')
          .update({
            status: 'completed',
            completed_at: new Date().toISOString()
          })
          .eq('id', enrollmentId);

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

      const { data: certificate, error } = await supabase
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

      console.log(`ðŸŽ“ Certificat gÉ©nÉ©rÉ©: ${certificateNumber} pour ${studentName}`);
      return certificate;
    } catch (error) {
      console.error('Erreur gÉ©nÉ©ration certificat:', error);
      throw error;
    }
  },

  // RÉ©cupÉ©rer un certificat par enrollment_id
  async getCertificateByEnrollment(enrollmentId) {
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

