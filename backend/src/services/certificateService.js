import { supabase } from '../config/supabase.js';
import { isPostgresConfigured, pgPool } from '../config/postgres.js';

export const certificateService = {
  // RÉ©cupÉ©rer le certificat d'un É©tudiant pour un cours
  async getCertificate(enrollmentId) {
    if (isPostgresConfigured() && pgPool) {
      try {
        const { rows } = await pgPool.query(`SELECT * FROM certificates WHERE enrollment_id = $1 LIMIT 1`, [enrollmentId]);
        return rows[0] || null;
      } catch (pgError) { console.warn('PG getCertificate failed:', pgError.message); }
    }
    const { data, error } = await supabase.from('certificates').select('*').eq('enrollment_id', enrollmentId).single();
    if (error) { if (error.code === 'PGRST116') return null; throw error; }
    return data;
  },

  // RÉ©cupÉ©rer tous les certificats d'un É©tudiant
  async getStudentCertificates(studentId) {
    if (isPostgresConfigured() && pgPool) {
      try {
        const { rows } = await pgPool.query(
          `SELECT cert.*, json_build_object('courses', json_build_object('title', c.title)) AS enrollments
           FROM certificates cert
           JOIN enrollments e ON e.id = cert.enrollment_id
           JOIN courses c ON c.id = e.course_id
           WHERE e.student_id = $1`,
          [studentId]
        );
        return rows;
      } catch (pgError) { console.warn('PG getStudentCertificates failed:', pgError.message); }
    }
    const { data, error } = await supabase.from('certificates')
      .select('*, enrollments (courses (title))').eq('enrollments.student_id', studentId);
    if (error) throw error;
    return data;
  }
};
