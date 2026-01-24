import { supabase } from '../config/supabase.js';

export const certificateService = {
  // Récupérer le certificat d'un étudiant pour un cours
  async getCertificate(enrollmentId) {
    const { data, error } = await supabase
      .from('certificates')
      .select('*')
      .eq('enrollment_id', enrollmentId)
      .single();

    if (error) {
      if (error.code === 'PGRST116') {
        return null; // Pas de certificat trouvé
      }
      throw error;
    }

    return data;
  },

  // Récupérer tous les certificats d'un étudiant
  async getStudentCertificates(studentId) {
    const { data, error } = await supabase
      .from('certificates')
      .select(`
        *,
        enrollments (
          courses (title)
        )
      `)
      .eq('enrollments.student_id', studentId);

    if (error) throw error;
    return data;
  }
};
