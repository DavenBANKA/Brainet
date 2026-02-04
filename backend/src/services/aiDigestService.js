
import { supabase } from '../config/supabase.js';

export const aiDigestService = {
    async getSmartDigest(userId) {
        try {
            // 1. Get recent progress
            const { data: recentEvaluations } = await supabase
                .from('evaluation_submissions')
                .select('*, enrollments(courses(title))')
                .eq('enrollments.student_id', userId)
                .order('created_at', { ascending: false })
                .limit(1);

            // 2. Get review items for today
            const today = new Date().toISOString().split('T')[0];
            const { count: reviewCount } = await supabase
                .from('student_learning_memory')
                .select('*', { count: 'exact', head: true })
                .eq('student_id', userId)
                .lte('next_review_date', today);

            // 3. Get social activity in groups
            const { data: myGroups } = await supabase
                .from('group_members')
                .select('group_id')
                .eq('student_id', userId);

            const groupIds = myGroups?.map(g => g.group_id) || [];
            let recentSocialCount = 0;
            if (groupIds.length > 0) {
                const { count } = await supabase
                    .from('social_posts')
                    .select('*', { count: 'exact', head: true })
                    .in('group_id', groupIds)
                    .gte('created_at', new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString());
                recentSocialCount = count || 0;
            }

            // 4. Construct the Dynamic Digest Message
            const tones = {
                motivational: [
                    "L'excellence n'est pas un acte, c'est une habitude. Prêt à repousser vos limites ?",
                    "Chaque jour est une opportunité de devenir la meilleure version de vous-même.",
                    "Le savoir est la seule richesse que l'on peut donner sans s'appauvrir. On continue ?",
                ],
                friendly: [
                    "Ravi de vous revoir ! On s'y remet ?",
                    "C'est une superbe journée pour apprendre quelque chose de nouveau, vous ne trouvez pas ?",
                    "Brainet à votre service. Quel est le programme pour aujourd'hui ?",
                ],
                challenging: [
                    "Le monde change vite, mais vous changez plus vite encore. Prêt pour le défi ?",
                    "Votre potentiel est illimité. Voyons jusqu'où nous pouvons aller aujourd'hui.",
                    "La zone de confort est un bel endroit, mais rien n'y pousse. On en sort ?"
                ]
            };

            const randomTone = Object.keys(tones)[Math.floor(Math.random() * Object.keys(tones).length)];
            let message = tones[randomTone][Math.floor(Math.random() * tones[randomTone].length)];

            if (recentEvaluations && recentEvaluations.length > 0) {
                const lastEval = recentEvaluations[0];
                const courseTitle = lastEval.enrollments.courses.title;

                const feedbackVariants = lastEval.grade >= 80 ? [
                    `Incroyable performance sur "${courseTitle}" hier ! Vous avez l'étoffe d'un leader.`,
                    `Votre score sur "${courseTitle}" était impressionnant. Prêt à conquérir un nouveau sommet ?`,
                    `Hier, vous avez brillé sur "${courseTitle}". Gardons ce momentum !`
                ] : [
                    `L'échec est le fondement de la réussite. On analyse "${courseTitle}" ensemble aujourd'hui ?`,
                    `Hier était une leçon, aujourd'hui est une opportunité. "${courseTitle}" n'a qu'à bien se tenir.`,
                    `On ne perd jamais, soit on gagne, soit on apprend. Prêt à dompter "${courseTitle}" ?`
                ];

                message = feedbackVariants[Math.floor(Math.random() * feedbackVariants.length)];
            }

            const tasks = [];
            if (reviewCount > 0) {
                const reviewVariants = [
                    `Votre mémoire attend ses ${reviewCount} concepts du jour.`,
                    `${reviewCount} pépites de savoir ont besoin d'être rafraîchies dans votre esprit.`,
                    `Ne laissez pas la courbe de l'oubli gagner : ${reviewCount} révisions vous attendent.`
                ];
                tasks.push(reviewVariants[Math.floor(Math.random() * reviewVariants.length)]);
            }
            if (recentSocialCount > 0) {
                tasks.push(`Il y a du mouvement dans vos cercles (${recentSocialCount} nouvelles activités).`);
            }

            return {
                message,
                highlights: tasks,
                timestamp: new Date().toISOString()
            };
        } catch (error) {
            console.error("Smart Digest failed:", error);
            return {
                message: "Content de vous revoir ! Prêt à continuer votre ascension ?",
                highlights: ["Vos cours vous attendent pour une nouvelle dose de savoir."],
                timestamp: new Date().toISOString()
            };
        }
    }
};
