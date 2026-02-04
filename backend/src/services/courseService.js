import { supabase } from '../config/supabase.js';

export const courseService = {
  // CrÉ©er un cours complet avec modules, É©valuations et examen final
  async createCourse(courseData) {
    const { course_id, modules, evaluations, final_exam, course_info } = courseData;

    // CrÉ©er le cours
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

    // Stocker les mÉ©tadonnÉ©es
    const { error: metaError } = await supabase
      .from('course_metadata')
      .insert({
        course_id: course.id,
        subject: course_info.subject,
        level: course_info.level
      });

    if (metaError) throw metaError;

    // InsÉ©rer tous les modules quotidiens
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

    // InsÉ©rer les É©valuations hebdomadaires (jours 7, 14, 21, 28)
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

    // InsÉ©rer l'examen final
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

  // RÉ©cupÉ©rer un cours complet
  async getCourse(courseId) {
    const { data: course, error } = await supabase
      .from('courses')
      .select('*')
      .eq('id', courseId)
      .single();

    if (error) throw error;
    return course;
  },

  // RÉ©cupÉ©rer tous les cours
  async getAllCourses() {
    const { data, error } = await supabase
      .from('courses')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) throw error;
    return data;
  },

  // Log an interest to personalize recommendations
  async logInterest(userId, subject) {
    if (!userId || !subject) return;
    try {
      await supabase.rpc('log_user_interest', { uid: userId, subj: subject });
    } catch (e) {
      console.warn("Log interest failed:", e.message);
    }
  },

  // Get Personalized Recommendations (Hybrid: Content + Collaborative)
  async getPersonalizedRecommendations(userId) {
    try {
      // --- 1. PREPARATION ---
      const { data: myEnrollments } = await supabase
        .from('enrollments')
        .select('course_id')
        .eq('student_id', userId);
      const enrolledIds = myEnrollments?.map(e => e.course_id) || [];

      // --- 2. COLLABORATIVE FILTERING (Social Proof) ---
      // "Users who followed your courses also followed..."
      let collaborativeRecs = [];
      if (enrolledIds.length > 0) {
        // Find users who have at least one common course
        const { data: similarUsers } = await supabase
          .from('enrollments')
          .select('student_id')
          .in('course_id', enrolledIds)
          .neq('student_id', userId)
          .limit(50);

        const similarUserIds = [...new Set(similarUsers?.map(u => u.student_id) || [])];

        if (similarUserIds.length > 0) {
          // Get courses taken by those similar users
          const { data: socialCourses } = await supabase
            .from('enrollments')
            .select('course_id, courses(*)')
            .in('student_id', similarUserIds)
            .not('course_id', 'in', `(${enrolledIds.join(',') || 'NULL'})`)
            .limit(20);

          // Count occurrences to weight them
          const counts = {};
          socialCourses?.forEach(sc => {
            if (!counts[sc.course_id]) counts[sc.course_id] = { ...sc.courses, weight: 0 };
            counts[sc.course_id].weight += 1;
          });

          collaborativeRecs = Object.values(counts)
            .sort((a, b) => b.weight - a.weight)
            .slice(0, 5);
        }
      }

      // --- 3. CONTENT-BASED FILTERING (Interests) ---
      const { data: interests } = await supabase
        .from('user_interests')
        .select('subject, weight')
        .eq('user_id', userId)
        .order('weight', { ascending: false });

      const topSubjects = interests?.map(i => i.subject) || [];

      let contentRecs = [];
      if (topSubjects.length > 0) {
        const { data: recsBySubject } = await supabase
          .from('course_metadata')
          .select('course_id, courses(*)')
          .in('subject', topSubjects.slice(0, 5))
          .not('course_id', 'in', `(${enrolledIds.join(',') || 'NULL'})`)
          .limit(10);

        contentRecs = recsBySubject?.map(r => r.courses) || [];
      }

      // --- 4. HYBRID MERGE ---
      // Combine both results, prioritizing Social Proof if available
      let finalRecs = [...collaborativeRecs];

      // Fill with content-based
      contentRecs.forEach(cr => {
        if (!finalRecs.find(f => f.id === cr.id)) {
          finalRecs.push(cr);
        }
      });

      // --- 5. FALLBACK (Trending) ---
      if (finalRecs.length < 4) {
        const { data: recent } = await supabase
          .from('courses')
          .select('*')
          .not('id', 'in', `(${enrolledIds.join(',') || 'NULL'})`)
          .order('created_at', { ascending: false })
          .limit(10);

        recent?.forEach(c => {
          if (!finalRecs.find(f => f.id === c.id)) {
            finalRecs.push(c);
          }
        });
      }

      return finalRecs.slice(0, 5);
    } catch (e) {
      console.error("Hybrid Recommendations failed:", e);
      return [];
    }
  }
};
