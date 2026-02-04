import { supabase } from '../config/supabase.js';

export const certificateService = {
  // RÉ©cupÉ©rer le certificat d'un É©tudiant pour un cours
  async getCertificate(enrollmentId) {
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

  // RÉ©cupÉ©rer tous les certificats d'un É©tudiant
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
