import { supabase } from '../config/supabase.js';

export const courseService = {
  // Créer un cours complet avec modules, évaluations et examen final
  async createCourse(courseData) {
    const { course_id, modules, evaluations, final_exam, course_info } = courseData;

    // Créer le cours
    const { data: course, error: courseError } = await supabase
      .from('courses')
      .insert({
        id: course_id,
        title: course_info.title,
        description: course_info.description,
        duration_days: 30
      })
      .select()
      .single();

    if (courseError) throw courseError;

    // Stocker les métadonnées
    const { error: metaError } = await supabase
      .from('course_metadata')
      .insert({
        course_id: course.id,
        subject: course_info.subject,
        level: course_info.level
      });

    if (metaError) throw metaError;

    // Insérer tous les modules quotidiens
    const modulesToInsert = modules.map(module => ({
      course_id: course.id,
      day_number: module.day_number,
      title: module.title,
      content: module.content,
      exercises: module.exercises,
      daily_quiz: module.daily_quiz,
      estimated_duration: module.estimated_duration
    }));

    const { error: modulesError } = await supabase
      .from('daily_modules')
      .insert(modulesToInsert);

    if (modulesError) throw modulesError;

    // Insérer les évaluations hebdomadaires (jours 7, 14, 21, 28)
    const evaluationsToInsert = evaluations.map(evaluation => ({
      course_id: course.id,
      day_number: evaluation.day_number,
      questions: evaluation.questions,
      correct_answers: evaluation.correct_answers
    }));

    const { error: evalsError } = await supabase
      .from('evaluations')
      .insert(evaluationsToInsert);

    if (evalsError) throw evalsError;

    // Insérer l'examen final
    const { error: examError } = await supabase
      .from('final_exams')
      .insert({
        course_id: course.id,
        questions: final_exam.questions,
        correct_answers: final_exam.correct_answers
      });

    if (examError) throw examError;

    return course;
  },

  // Récupérer un cours complet
  async getCourse(courseId) {
    const { data: course, error } = await supabase
      .from('courses')
      .select('*')
      .eq('id', courseId)
      .single();

    if (error) throw error;
    return course;
  },

  // Récupérer tous les cours
  async getAllCourses() {
    const { data, error } = await supabase
      .from('courses')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) throw error;
    return data;
  }
};
