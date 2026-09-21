import { supabase } from '../config/supabase.js';

export const constellationService = {
    /**
     * Generates a tailored structural graph of the user's ecosystem.
     * Handles: Students, Personal Accounts, and Organizations.
     */
    async getGraph(userId, role) {
        try {
            const nodes = [];
            const links = [];

            // 0. COMMON DATA: POSTS & FOLLOWS
            const [postsRes, followsRes, followersRes] = await Promise.all([
                supabase.from('social_posts').select('id, content, created_at, likes_count')
                    .eq('author_id', userId).eq('author_type', role === 'organization' ? 'organization' : 'student').limit(15),

                supabase.from('social_follows').select('following_id, following_type').eq('follower_id', userId),

                supabase.from('social_follows').select('follower_id').eq('following_id', userId)
            ]);

            // 1. CORE NODE
            nodes.push({
                id: 'core',
                label: role === 'organization' ? 'BUSINESS CORE' : 'NEURAL CORE',
                type: 'core',
                val: 35,
                meta: { description: role === 'organization' ? 'Centre de commandement de votre entreprise.' : 'Centre de traitement de données et conscience académique.' }
            });

            // 2. ROLE-SPECIFIC LOGIC
            if (role === 'organization') {
                await this._buildOrganizationNodes(userId, nodes, links);
            } else {
                await this._buildStudentNodes(userId, nodes, links);
            }

            // 3. SOCIAL HUB (Common)
            if (postsRes.data?.length > 0) {
                const socialHubId = 'hub-social';
                nodes.push({
                    id: socialHubId,
                    label: 'PUBLICATIONS',
                    type: 'hub',
                    val: 22,
                    meta: { description: 'Index de votre communication sur Brainet.' }
                });
                links.push({ source: 'core', target: socialHubId, distance: 180 });

                postsRes.data.forEach(post => {
                    nodes.push({
                        id: `post-${post.id}`,
                        label: `POST #${post.id.substring(0, 4)}`,
                        type: 'post',
                        val: 10 + (post.likes_count || 0),
                        meta: {
                            content: post.content.substring(0, 50) + '...',
                            likes: post.likes_count,
                            date: new Date(post.created_at).toLocaleDateString()
                        }
                    });
                    links.push({ source: socialHubId, target: `post-${post.id}`, distance: 90 });
                });
            }

            // 4. INFLUENCE HUB (Followers / Network)
            const followersCount = followersRes.data?.length || 0;
            if (followersCount > 0 || (followsRes.data?.length > 0)) {
                const networkHubId = 'hub-network';
                nodes.push({
                    id: networkHubId,
                    label: role === 'organization' ? 'INFLUENCE' : 'RÉSEAU',
                    type: 'hub',
                    val: 20,
                    meta: { description: role === 'organization' ? 'Impact de votre marque sur la communauté.' : 'Connexions avec d\'autres esprits Élite.' }
                });
                links.push({ source: 'core', target: networkHubId, distance: 200 });

                // Add a few representative network nodes
                const networkSample = followsRes.data?.slice(0, 5) || [];
                for (const f of networkSample) {
                    nodes.push({
                        id: `follow-${f.following_id}`,
                        label: 'UNITÉ EXTERNE', // Placeholder name
                        type: f.following_type === 'organization' ? 'organization' : 'student',
                        val: 12,
                        meta: { description: `Lien avec ${f.following_type}` }
                    });
                    links.push({ source: networkHubId, target: `follow-${f.following_id}`, distance: 100 });
                }
            }

            return { nodes, links };
        } catch (error) {
            console.error('Constellation Graph Error:', error);
            return { nodes: [], links: [] };
        }
    },

    async _buildStudentNodes(userId, nodes, links) {
        const { data: enrolls } = await supabase.from('student_enrollments').select(`
      id, status, progress_percent,
      course: courses (id, title, category)
    `).eq('student_id', userId);

        if (!enrolls?.length) return;

        const categories = {};
        enrolls.forEach(enroll => {
            const c = enroll.course;
            if (!c) return;

            if (!categories[c.category]) {
                const catId = `cat-${c.category.replace(/\s+/g, '-').toLowerCase()}`;
                categories[c.category] = catId;
                nodes.push({
                    id: catId,
                    label: c.category.toUpperCase(),
                    type: 'category',
                    val: 18,
                    meta: { description: `Pôle stratégique : ${c.category}` }
                });
                links.push({ source: 'core', target: catId, distance: 160 });
            }

            nodes.push({
                id: `course-${c.id}`,
                label: c.title,
                type: 'knowledge',
                val: 10 + (enroll.progress_percent / 10),
                meta: { status: enroll.status, progress: enroll.progress_percent }
            });
            links.push({ source: categories[c.category], target: `course-${c.id}`, distance: 90 });
        });
    },

    async _buildOrganizationNodes(orgId, nodes, links) {
        // 1. Fetch Provided Courses
        const { data: courses } = await supabase.from('courses').select('id, title, category, student_count')
            .eq('organization_id', orgId);

        if (courses?.length > 0) {
            const catalogHubId = 'hub-catalog';
            nodes.push({
                id: catalogHubId,
                label: 'CATALOGUE FORMATIONS',
                type: 'hub',
                val: 25,
                meta: { description: 'Vos modules de formation actifs.' }
            });
            links.push({ source: 'core', target: catalogHubId, distance: 170 });

            courses.forEach(c => {
                nodes.push({
                    id: `course-${c.id}`,
                    label: c.title,
                    type: 'organization_course',
                    val: 14 + (Math.log10(c.student_count + 1) * 2),
                    meta: { description: `${c.student_count} étudiants inscrits.` }
                });
                links.push({ source: catalogHubId, target: `course-${c.id}`, distance: 100 });
            });
        }
    }
};
