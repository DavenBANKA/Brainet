import { supabase } from '../config/supabase.js';
import { withBrainetOrganization } from '../config/brainetOrg.js';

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
      .insert(
        withBrainetOrganization({
          course_id: course.id,
          questions: final_exam.questions,
          correct_answers: final_exam.correct_answers
        })
      );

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

      const enrolledIds = myEnrollments?.map(e => String(e.course_id)) || [];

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
          const { data: socialEnrollments } = await supabase
            .from('enrollments')
            .select('course_id')
            .in('student_id', similarUserIds)
            .limit(100);

          if (socialEnrollments && socialEnrollments.length > 0) {
            const candidateIds = socialEnrollments
              .map(e => e.course_id)
              .filter(id => !enrolledIds.includes(String(id)));

            if (candidateIds.length > 0) {
              // Manual fetch of course details
              const { data: courses } = await supabase
                .from('courses')
                .select('*')
                .in('id', candidateIds);

              if (courses) {
                // Count occurrences to weight them
                const counts = {};
                socialEnrollments.forEach(se => {
                  const c = courses.find(cx => String(cx.id) === String(se.course_id));
                  if (c) {
                    if (!counts[c.id]) counts[c.id] = { ...c, weight: 0 };
                    counts[c.id].weight += 1;
                  }
                });

                collaborativeRecs = Object.values(counts)
                  .sort((a, b) => b.weight - a.weight)
                  .slice(0, 5);
              }
            }
          }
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
        const { data: metas } = await supabase
          .from('course_metadata')
          .select('course_id')
          .in('subject', topSubjects.slice(0, 5))
          .limit(20);

        const metaCourseIds = metas?.map(m => m.course_id).filter(id => !enrolledIds.includes(String(id))) || [];

        if (metaCourseIds.length > 0) {
          const { data: courses } = await supabase
            .from('courses')
            .select('*')
            .in('id', metaCourseIds)
            .limit(10);

          contentRecs = courses || [];
        }
      }

      // --- 4. HYBRID MERGE ---
      let finalRecs = [...collaborativeRecs];

      contentRecs.forEach(cr => {
        if (!finalRecs.find(f => String(f.id) === String(cr.id))) {
          finalRecs.push(cr);
        }
      });

      // --- 5. FALLBACK (Trending) ---
      // If we still don't have enough, or if user is new, show latest courses
      if (finalRecs.length < 5) {
        // Since NOT IN syntax can be tricky with empty arrays in Supabase sometimes, we check locally
        const { data: recent } = await supabase
          .from('courses')
          .select('*')
          .eq('is_published', true)
          .order('created_at', { ascending: false })
          .limit(10);

        recent?.forEach(c => {
          if (!finalRecs.find(f => String(f.id) === String(c.id)) && !enrolledIds.includes(String(c.id))) {
            finalRecs.push(c);
          }
        });
      }

      return finalRecs.slice(0, 4); // Limit to 4 cards for UI
    } catch (e) {
      console.error("Hybrid Recommendations failed:", e);
      // Return empty array instead of crashing so UI can handle it or show skeletons
      return [];
    }
  }
};
