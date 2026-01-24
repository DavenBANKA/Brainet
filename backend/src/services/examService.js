import { supabase } from '../config/supabase.js';

export const examService = {
  // Récupérer l'examen final d'un cours
  async getFinalExam(courseId) {
    const { data, error } = await supabase
      .from('final_exams')
      .select('*')
      .eq('course_id', courseId)
      .single();

    if (error) throw error;
    return data;
  },

  // Soumettre l'examen final et calculer la note
  async submitFinalExam(enrollmentId, finalExamId, answers) {
    // Récupérer les bonnes réponses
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

    // Mettre à jour la note finale dans l'inscription
    const { error: updateError } = await supabase
      .from('enrollments')
      .update({
        final_grade: grade,
        status: 'completed'
      })
      .eq('id', enrollmentId);

    if (updateError) throw updateError;

    // Si la note est >= 80%, générer un certificat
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

// Fonction pour générer un certificat
async function generateCertificate(enrollmentId, grade) {
  // Récupérer les informations de l'inscription
  const { data: enrollment, error: enrollError } = await supabase
    .from('enrollments')
    .select(`
      *,
      students (name),
      courses (title)
    `)
    .eq('id', enrollmentId)
    .single();

  if (enrollError) throw enrollError;

  // Créer le certificat
  const { data, error } = await supabase
    .from('certificates')
    .insert({
      enrollment_id: enrollmentId,
      student_name: enrollment.students.name,
      course_title: enrollment.courses.title,
      grade: grade,
      issued_at: new Date().toISOString()
    })
    .select()
    .single();

  if (error) throw error;
  return data;
}
