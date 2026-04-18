import { supabase } from '../config/supabase.js';
import { withBrainetOrganization } from '../config/brainetOrg.js';

export const examService = {
  // RÉ©cupÉ©rer l'examen final d'un cours
  async getFinalExam(courseId) {
    const { data, error } = await supabase
      .from('final_exams')
      .select('*')
      .eq('course_id', courseId)
      .maybeSingle();

    if (data) return data;

    // Si non trouvÉ©, on le gÉ©nÉ¨re à la volÉ©e
    console.log(`ðŸŽ“ Examen final manquant pour cours ${courseId}. GÉ©nÉ©ration à la volÉ©e...`);

    try {
      const { aiCourseGenerator } = await import('./aiCourseGenerator.js');

      // RÉ©cupÉ©rer le sujet et les modules
      const { data: metadata } = await supabase
        .from('course_metadata')
        .select('subject')
        .eq('course_id', courseId)
        .single();

      const { data: allModules } = await supabase
        .from('daily_modules')
        .select('*')
        .eq('course_id', courseId)
        .order('day_number', { ascending: true });

      const finalExam = await aiCourseGenerator.generateFinalExam(
        metadata?.subject || 'Formation',
        allModules || []
      );

      const { data: newExam, error: insertError } = await supabase
        .from('final_exams')
        .insert(
          withBrainetOrganization({
            course_id: courseId,
            questions: finalExam.questions,
            correct_answers: finalExam.correct_answers
          })
        )
        .select()
        .single();

      if (insertError) throw insertError;
      return newExam;
    } catch (genError) {
      console.error("Erreur gÉ©nÉ©ration examen à la volÉ©e:", genError.message);
      throw new Error("L'examen final est en cours de prÉ©paration. Veuillez rÉ©essayer dans un instant.");
    }
  },

  // Soumettre l'examen final et calculer la note
  async submitFinalExam(enrollmentId, finalExamId, answers) {
    // RÉ©cupÉ©rer les bonnes rÉ©ponses
    const { data: exam, error: examError } = await supabase
      .from('final_exams')
      .select('correct_answers, questions')
      .eq('id', finalExamId)
      .single();

    if (examError) throw examError;

    // Calculer la note
    const grade = calculateGrade(answers, exam.correct_answers);

    // Enregistrer la soumission
    const { data: submission, error: subError } = await supabase
      .from('final_exam_submissions')
      .insert({
        enrollment_id: enrollmentId,
        final_exam_id: finalExamId,
        answers: answers,
        grade: grade
      })
      .select()
      .single();

    if (subError) throw subError;

    // Mettre É  jour la note finale dans l'inscription
    const { error: updateError } = await supabase
      .from('enrollments')
      .update({
        final_grade: grade,
        status: 'completed'
      })
      .eq('id', enrollmentId);

    if (updateError) throw updateError;

    // Si la note est >= 80%, gÉ©nÉ©rer un certificat
    if (grade >= 80) {
      await generateCertificate(enrollmentId, grade);
    }

    return {
      ...submission,
      total_questions: exam.questions.length,
      passed: grade >= 80
    };
  }
};

// Fonction pour calculer la note
function calculateGrade(studentAnswers, correctAnswers) {
  let correct = 0;
  const total = correctAnswers.length;

  for (let i = 0; i < total; i++) {
    if (JSON.stringify(studentAnswers[i]) === JSON.stringify(correctAnswers[i])) {
      correct++;
    }
  }

  return (correct / total) * 100;
}

// Fonction pour gÉ©nÉ©rer un certificat
async function generateCertificate(enrollmentId, grade) {
  // RÉ©cupÉ©rer les informations de l'inscription
  const { data: enrollment, error: enrollError } = await supabase
    .from('enrollments')
    .select(`
      *,
      students (first_name, last_name),
      courses (title)
    `)
    .eq('id', enrollmentId)
    .single();

  if (enrollError) throw enrollError;

  // CrÉ©er le certificat
  const { data, error } = await supabase
    .from('certificates')
    .insert({
      enrollment_id: enrollmentId,
      student_name: `${enrollment.students.first_name} ${enrollment.students.last_name}`,
      course_title: enrollment.courses.title,
      grade: grade,
      issued_at: new Date().toISOString()
    })
    .select()
    .single();

  if (error) throw error;
  return data;
}
