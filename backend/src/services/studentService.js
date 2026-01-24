import { supabase } from '../config/supabase.js';

export const studentService = {
  // Créer un étudiant
  async createStudent(studentData) {
    const { data, error } = await supabase
      .from('students')
      .insert({
        name: studentData.name,
        email: studentData.email
      })
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  // Récupérer un étudiant
  async getStudent(studentId) {
    const { data, error } = await supabase
      .from('students')
      .select('*')
      .eq('id', studentId)
      .single();

    if (error) throw error;
    return data;
  },

  // Inscrire un étudiant à un cours
  async enrollStudent(studentId, courseId, startDate) {
    const { data, error } = await supabase
      .from('enrollments')
      .insert({
        student_id: studentId,
        course_id: courseId,
        start_date: startDate || new Date().toISOString().split('T')[0],
        current_day: 1,
        status: 'active'
      })
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  // Récupérer les inscriptions d'un étudiant
  async getEnrollments(studentId) {
    const { data, error } = await supabase
      .from('enrollments')
      .select(`
        *,
        courses (*)
      `)
      .eq('student_id', studentId);

    if (error) throw error;
    return data;
  },

  // Mettre à jour automatiquement le current_day basé sur la date d'inscription
  async updateEnrollmentProgress(enrollmentId) {
    // Récupérer l'inscription
    const { data: enrollment, error: fetchError } = await supabase
      .from('enrollments')
      .select('created_at, start_date, current_day')
      .eq('id', enrollmentId)
      .single();

    if (fetchError) throw fetchError;

    // Calculer le jour actuel basé sur la date d'inscription
    const enrollmentDate = new Date(enrollment.created_at || enrollment.start_date);
    const today = new Date();
    const daysSinceEnrollment = Math.floor((today - enrollmentDate) / (1000 * 60 * 60 * 24)) + 1;
    const actualCurrentDay = Math.min(daysSinceEnrollment, 30); // Max 30 jours

    // Mettre à jour seulement si le jour a changé
    if (actualCurrentDay !== enrollment.current_day) {
      const { data, error: updateError } = await supabase
        .from('enrollments')
        .update({ current_day: actualCurrentDay })
        .eq('id', enrollmentId)
        .select()
        .single();

      if (updateError) throw updateError;
      return { updated: true, current_day: actualCurrentDay, data };
    }

    return { updated: false, current_day: enrollment.current_day };
  }
};
