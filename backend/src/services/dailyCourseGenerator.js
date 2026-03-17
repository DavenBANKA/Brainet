// Service de gÉ©nÉ©ration automatique des cours quotidiens pour la page "Types de cours"
import { supabase } from '../config/supabase.js';
import { isPostgresConfigured, pgPool } from '../config/postgres.js';

export const dailyCourseGenerator = {
  // Pool massif de sujets de cours dans tous les domaines
  courseTopics: [
    // Tech & Programming
    { title: 'Blockchain et Cryptomonnaies', description: 'DÉ©couvrez la technologie blockchain, crÉ©ez des smart contracts et comprenez l\'É©cosystÉ¨me crypto', level: 'IntermÉ©diaire', category: 'Technologie' },
    { title: 'Brainetgence Artificielle GÉ©nÉ©rative', description: 'Explorez GPT, DALL-E et crÉ©ez vos propres applications d\'IA gÉ©nÉ©rative', level: 'AvancÉ©', category: 'IA' },
    { title: 'CybersÉ©curitÉ© É‰thique', description: 'Apprenez le pentesting, la sÉ©curitÉ© rÉ©seau et protÉ©gez les systÉ¨mes informatiques', level: 'AvancÉ©', category: 'SÉ©curitÉ©' },
    { title: 'DÉ©veloppement de Jeux VidÉ©o', description: 'CrÉ©ez vos propres jeux avec Unity et C#, de l\'idÉ©e É  la publication', level: 'IntermÉ©diaire', category: 'DÉ©veloppement' },
    { title: 'Architecture Cloud AWS', description: 'Concevez et dÉ©ployez des infrastructures cloud scalables et sÉ©curisÉ©es sur AWS', level: 'AvancÉ©', category: 'Cloud' },
    { title: 'Automatisation avec Python', description: 'Automatisez vos tÉ¢ches quotidiennes avec Python, Selenium et les APIs', level: 'IntermÉ©diaire', category: 'DÉ©veloppement' },
    { title: 'RÉ©alitÉ© Virtuelle et AR', description: 'DÉ©veloppez des expÉ©riences immersives en VR et rÉ©alitÉ© augmentÉ©e', level: 'AvancÉ©', category: 'Technologie' },
    { title: 'IoT et Objets ConnectÉ©s', description: 'CrÉ©ez vos propres objets connectÉ©s avec Arduino, Raspberry Pi et les capteurs', level: 'IntermÉ©diaire', category: 'Technologie' },
    { title: 'Quantum Computing Basics', description: 'Introduction to quantum computing, qubits, and quantum algorithms', level: 'AvancÉ©', category: 'Technology' },
    { title: 'Rust Programming Language', description: 'Master systems programming with Rust for performance and safety', level: 'AvancÉ©', category: 'Development' },
    { title: 'GraphQL API Development', description: 'Build modern APIs with GraphQL, Apollo, and best practices', level: 'IntermÉ©diaire', category: 'Development' },
    { title: 'Kubernetes & Microservices', description: 'Deploy and orchestrate containerized applications at scale', level: 'AvancÉ©', category: 'DevOps' },

    // Creative & Design
    { title: 'Photographie Professionnelle', description: 'MaÉ®trisez les techniques de photographie, la composition et le post-traitement', level: 'DÉ©butant', category: 'CrÉ©ativitÉ©' },
    { title: 'Montage VidÉ©o avec Premiere Pro', description: 'CrÉ©ez des vidÉ©os professionnelles pour YouTube, TikTok et les rÉ©seaux sociaux', level: 'DÉ©butant', category: 'CrÉ©ativitÉ©' },
    { title: 'Animation 3D avec Blender', description: 'CrÉ©ez des animations 3D professionnelles pour le cinÉ©ma et les jeux', level: 'IntermÉ©diaire', category: 'CrÉ©ativitÉ©' },
    { title: 'Illustration Digitale', description: 'CrÉ©ez des illustrations professionnelles avec Procreate et Adobe Illustrator', level: 'DÉ©butant', category: 'CrÉ©ativitÉ©' },
    { title: 'Motion Design & After Effects', description: 'CrÉ©ez des animations graphiques É©poustouflantes pour la vidÉ©o et le web', level: 'IntermÉ©diaire', category: 'CrÉ©ativitÉ©' },
    { title: 'Character Design for Games', description: 'Learn to create compelling game characters from concept to final art', level: 'IntermÉ©diaire', category: 'Design' },
    { title: 'Typography & Lettering', description: 'Master the art of typography and hand lettering for branding', level: 'DÉ©butant', category: 'Design' },

    // Business & Finance
    { title: 'Trading et Analyse Technique', description: 'Apprenez É  trader sur les marchÉ©s financiers avec des stratÉ©gies É©prouvÉ©es', level: 'IntermÉ©diaire', category: 'Finance' },
    { title: 'CrÉ©ation d\'Entreprise', description: 'De l\'idÉ©e au lancement : crÉ©ez et dÉ©veloppez votre startup avec succÉ¨s', level: 'DÉ©butant', category: 'Business' },
    { title: 'Marketing Digital AvancÉ©', description: 'SEO, SEA, Social Media : maÉ®trisez tous les leviers du marketing digital', level: 'IntermÉ©diaire', category: 'Marketing' },
    { title: 'Investissement Immobilier', description: 'StratÉ©gies d\'investissement immobilier pour gÉ©nÉ©rer des revenus passifs', level: 'IntermÉ©diaire', category: 'Finance' },
    { title: 'E-commerce & Dropshipping', description: 'Lancez votre boutique en ligne rentable avec Shopify et les meilleures pratiques', level: 'DÉ©butant', category: 'Business' },
    { title: 'Personal Branding', description: 'Construisez votre marque personnelle et devenez une autoritÉ© dans votre domaine', level: 'DÉ©butant', category: 'Marketing' },
    { title: 'NÉ©gociation et Vente', description: 'Techniques avancÉ©es de nÉ©gociation et closing pour augmenter vos ventes', level: 'IntermÉ©diaire', category: 'Business' },
    { title: 'Gestion de Projet Agile', description: 'Scrum, Kanban : gÉ©rez vos projets avec les mÉ©thodes agiles', level: 'IntermÉ©diaire', category: 'Management' },

    // Health & Wellness
    { title: 'Nutrition et DiÉ©tÉ©tique', description: 'Comprenez la nutrition, crÉ©ez des plans alimentaires É©quilibrÉ©s et sains', level: 'DÉ©butant', category: 'SantÉ©' },
    { title: 'Yoga et MÉ©ditation', description: 'Pratiquez le yoga, la mÉ©ditation et trouvez l\'É©quilibre corps-esprit', level: 'DÉ©butant', category: 'Bien-Éªtre' },
    { title: 'Musculation et Fitness', description: 'Programmes d\'entraÉ®nement pour dÉ©velopper votre masse musculaire et votre force', level: 'DÉ©butant', category: 'Sport' },
    { title: 'Psychologie Positive', description: 'DÉ©veloppez votre bonheur, votre rÉ©silience et votre bien-Éªtre mental', level: 'DÉ©butant', category: 'DÉ©veloppement Personnel' },
    { title: 'Sommeil et RÉ©cupÉ©ration', description: 'Optimisez votre sommeil pour une meilleure santÉ© et performance', level: 'DÉ©butant', category: 'SantÉ©' },

    // Languages
    { title: 'Anglais des Affaires', description: 'MaÉ®trisez l\'anglais professionnel pour rÉ©ussir dans le monde des affaires', level: 'IntermÉ©diaire', category: 'Langues' },
    { title: 'Espagnol Conversationnel', description: 'Parlez espagnol couramment avec des conversations pratiques quotidiennes', level: 'DÉ©butant', category: 'Langues' },
    { title: 'Japonais pour DÉ©butants', description: 'Apprenez les bases du japonais : hiragana, katakana et conversations simples', level: 'DÉ©butant', category: 'Langues' },
    { title: 'Mandarin Chinese Essentials', description: 'Learn Mandarin Chinese from scratch with practical conversations', level: 'DÉ©butant', category: 'Languages' },
    { title: 'German for Business', description: 'Master business German for professional success in German-speaking markets', level: 'IntermÉ©diaire', category: 'Languages' },

    // Soft Skills
    { title: 'Prise de Parole en Public', description: 'Devenez un orateur captivant et surmontez votre peur de parler en public', level: 'DÉ©butant', category: 'Communication' },
    { title: 'Leadership et Management', description: 'DÉ©veloppez vos compÉ©tences de leader et managez des É©quipes performantes', level: 'IntermÉ©diaire', category: 'Management' },
    { title: 'Gestion du Temps', description: 'Techniques de productivitÉ© pour accomplir plus en moins de temps', level: 'DÉ©butant', category: 'ProductivitÉ©' },
    { title: 'Brainetgence É‰motionnelle', description: 'DÉ©veloppez votre QE pour de meilleures relations personnelles et professionnelles', level: 'DÉ©butant', category: 'DÉ©veloppement Personnel' },
    { title: 'PensÉ©e Critique', description: 'DÉ©veloppez votre esprit critique et prenez de meilleures dÉ©cisions', level: 'IntermÉ©diaire', category: 'DÉ©veloppement Personnel' },

    // Science & Tech
    { title: 'Astrophysique pour Tous', description: 'Explorez l\'univers, les trous noirs et les mystÉ¨res du cosmos', level: 'DÉ©butant', category: 'Science' },
    { title: 'Biologie MolÉ©culaire', description: 'Comprenez l\'ADN, les gÉ¨nes et les mÉ©canismes de la vie au niveau molÉ©culaire', level: 'AvancÉ©', category: 'Science' },
    { title: 'Chimie Organique', description: 'MaÉ®trisez les rÉ©actions organiques et la synthÉ¨se de molÉ©cules complexes', level: 'AvancÉ©', category: 'Science' },
    { title: 'Neurosciences Cognitives', description: 'DÉ©couvrez comment fonctionne le cerveau et la cognition humaine', level: 'IntermÉ©diaire', category: 'Science' },

    // Arts & Crafts
    { title: 'Poterie et CÉ©ramique', description: 'CrÉ©ez vos propres piÉ¨ces en cÉ©ramique du tournage É  l\'É©maillage', level: 'DÉ©butant', category: 'Artisanat' },
    { title: 'Couture et Mode', description: 'CrÉ©ez vos propres vÉªtements et accessoires de mode', level: 'DÉ©butant', category: 'Artisanat' },
    { title: 'Menuiserie et É‰bÉ©nisterie', description: 'Fabriquez vos propres meubles en bois avec des techniques professionnelles', level: 'IntermÉ©diaire', category: 'Artisanat' },
    { title: 'Calligraphie Moderne', description: 'MaÉ®trisez l\'art de la belle É©criture avec diffÉ©rents styles de calligraphie', level: 'DÉ©butant', category: 'Art' },

    // Gaming & Esports
    { title: 'StratÉ©gie League of Legends', description: 'AmÉ©liorez votre gameplay et grimpez les rangs avec des stratÉ©gies pro', level: 'IntermÉ©diaire', category: 'Gaming' },
    { title: 'Streaming sur Twitch', description: 'Lancez votre chaÉ®ne Twitch et construisez une communautÉ© engagÉ©e', level: 'DÉ©butant', category: 'Gaming' },
    { title: 'Game Design Fundamentals', description: 'Learn the principles of game design and create engaging gameplay', level: 'IntermÉ©diaire', category: 'Gaming' },

    // Legal & Compliance
    { title: 'Droit du Travail', description: 'Comprenez vos droits et obligations en tant qu\'employÉ© ou employeur', level: 'IntermÉ©diaire', category: 'Juridique' },
    { title: 'RGPD et Protection des DonnÉ©es', description: 'MaÉ®trisez le RGPD et assurez la conformitÉ© de votre entreprise', level: 'IntermÉ©diaire', category: 'Juridique' },
    { title: 'PropriÉ©tÉ© Intellectuelle', description: 'ProtÉ©gez vos crÉ©ations : brevets, marques et droits d\'auteur', level: 'IntermÉ©diaire', category: 'Juridique' },

    // Sustainability
    { title: 'Permaculture et Jardinage', description: 'CrÉ©ez votre jardin en permaculture pour une production durable', level: 'DÉ©butant', category: 'É‰cologie' },
    { title: 'É‰nergie Renouvelable', description: 'Comprenez les technologies solaires, É©oliennes et leur installation', level: 'IntermÉ©diaire', category: 'É‰cologie' },
    { title: 'ZÉ©ro DÉ©chet', description: 'Adoptez un mode de vie zÉ©ro dÉ©chet et rÉ©duisez votre impact environnemental', level: 'DÉ©butant', category: 'É‰cologie' },

    // Emerging Tech
    { title: 'Web3 et MÉ©tavers', description: 'Explorez le Web3, les NFTs et construisez dans le mÉ©tavers', level: 'AvancÉ©', category: 'Technologie' },
    { title: 'Biotechnologie', description: 'DÉ©couvrez CRISPR, l\'É©dition gÉ©nÉ©tique et les biotechnologies du futur', level: 'AvancÉ©', category: 'Science' },
    { title: 'Nanotechnologie', description: 'Explorez le monde de l\'infiniment petit et ses applications rÉ©volutionnaires', level: 'AvancÉ©', category: 'Science' },
    { title: 'Robotique et Automatisation', description: 'Construisez et programmez des robots pour l\'industrie et la maison', level: 'AvancÉ©', category: 'Technologie' }
  ],

  // GÉ©nÉ©rer le cours du jour basÉ© sur la date
  async generateDailyCourse() {
    const today = new Date();
    const dateString = today.toISOString().split('T')[0]; // Format: YYYY-MM-DD

    // VÉ©rifier si le cours du jour existe dÉ©jÉ 
    if (isPostgresConfigured() && pgPool) {
      try {
        const { rows } = await pgPool.query(
          `SELECT * FROM daily_featured_courses WHERE featured_date = $1 LIMIT 1`,
          [dateString]
        );
        if (rows[0]) {
          console.log(`Cours du jour déjà existant : ${rows[0].title}`);
          return rows[0];
        }
      } catch (pgError) {
        console.warn('PG generateDailyCourse existing fetch failed:', pgError.message);
      }
    }

    const { data: existingCourse } = await supabase
      .from('daily_featured_courses')
      .select('*')
      .eq('featured_date', dateString)
      .single();

    if (existingCourse) {
      console.log(`œ… Cours du jour dÉ©jÉ  existant : ${existingCourse.title}`);
      return existingCourse;
    }

    // Calculer l'index basÉ© sur le jour de l'annÉ©e
    const dayOfYear = Math.floor((today - new Date(today.getFullYear(), 0, 0)) / 86400000);
    const courseIndex = dayOfYear % this.courseTopics.length;
    const selectedCourse = this.courseTopics[courseIndex];

    // CrÉ©er le cours du jour dans la base de donnÉ©es
    if (isPostgresConfigured() && pgPool) {
      try {
        const { rows } = await pgPool.query(
          `INSERT INTO daily_featured_courses (featured_date, title, description, level, category)
           VALUES ($1, $2, $3, $4, $5)
           RETURNING *`,
          [
            dateString,
            selectedCourse.title,
            selectedCourse.description,
            selectedCourse.level,
            selectedCourse.category
          ]
        );
        console.log(`Nouveau cours du jour créé : ${rows[0].title}`);
        return rows[0];
      } catch (pgError) {
        console.warn('PG generateDailyCourse insert failed:', pgError.message);
      }
    }

    const { data: newCourse, error } = await supabase
      .from('daily_featured_courses')
      .insert({
        featured_date: dateString,
        title: selectedCourse.title,
        description: selectedCourse.description,
        level: selectedCourse.level,
        category: selectedCourse.category
      })
      .select()
      .single();

    if (error) {
      console.error('Œ Erreur crÉ©ation cours du jour:', error);
      return selectedCourse; // Retourner quand mÉªme le cours
    }

    console.log(`ðŸ”¥ Nouveau cours du jour crÉ©É© : ${newCourse.title}`);
    return newCourse;
  },

  // RÉ©cupÉ©rer le cours du jour (gÉ©nÉ¨re si nÉ©cessaire)
  async getTodaysCourse() {
    const today = new Date();
    const dateString = today.toISOString().split('T')[0];

    if (isPostgresConfigured() && pgPool) {
      try {
        const { rows } = await pgPool.query(
          `SELECT * FROM daily_featured_courses WHERE featured_date = $1 LIMIT 1`,
          [dateString]
        );
        if (rows[0]) return rows[0];
      } catch (pgError) {
        console.warn('PG getTodaysCourse failed:', pgError.message);
      }
    }

    const { data: course } = await supabase
      .from('daily_featured_courses')
      .select('*')
      .eq('featured_date', dateString)
      .single();

    if (course) {
      return course;
    }

    // Si pas de cours, le gÉ©nÉ©rer automatiquement
    return await this.generateDailyCourse();
  },

  // PrÉ©-gÉ©nÉ©rer les cours pour les 7 prochains jours
  async preGenerateUpcomingCourses() {
    try {
      console.log('ðŸ“… PrÉ©-gÉ©nÉ©ration des cours pour les 7 prochains jours...');

      for (let i = 0; i <= 7; i++) {
        const futureDate = new Date();
        futureDate.setDate(futureDate.getDate() + i);
        const dateString = futureDate.toISOString().split('T')[0];

        // VÉ©rifier si le cours existe dÉ©jÉ 
        let existingCourse = null;
        if (isPostgresConfigured() && pgPool) {
          try {
            const { rows } = await pgPool.query(
              `SELECT id FROM daily_featured_courses WHERE featured_date = $1 LIMIT 1`,
              [dateString]
            );
            existingCourse = rows[0] || null;
          } catch (pgError) {
            console.warn('PG preGenerateUpcomingCourses existing fetch failed:', pgError.message);
          }
        }

        if (!existingCourse) {
          const { data } = await supabase
            .from('daily_featured_courses')
            .select('id')
            .eq('featured_date', dateString)
            .single();
          existingCourse = data;
        }

        if (!existingCourse) {
          // Calculer l'index pour cette date
          const dayOfYear = Math.floor((futureDate - new Date(futureDate.getFullYear(), 0, 0)) / 86400000);
          const courseIndex = dayOfYear % this.courseTopics.length;
          const selectedCourse = this.courseTopics[courseIndex];

          // CrÉ©er le cours
          if (isPostgresConfigured() && pgPool) {
            try {
              await pgPool.query(
                `INSERT INTO daily_featured_courses (featured_date, title, description, level, category)
                 VALUES ($1, $2, $3, $4, $5)`,
                [dateString, selectedCourse.title, selectedCourse.description, selectedCourse.level, selectedCourse.category]
              );
            } catch (pgError) {
              console.warn('PG preGenerateUpcomingCourses insert failed:', pgError.message);
              await supabase
                .from('daily_featured_courses')
                .insert({
                  featured_date: dateString,
                  title: selectedCourse.title,
                  description: selectedCourse.description,
                  level: selectedCourse.level,
                  category: selectedCourse.category
                });
            }
          } else {
            await supabase
              .from('daily_featured_courses')
              .insert({
                featured_date: dateString,
                title: selectedCourse.title,
                description: selectedCourse.description,
                level: selectedCourse.level,
                category: selectedCourse.category
              });
          }

          console.log(`œ… Cours prÉ©-gÉ©nÉ©rÉ© pour ${dateString}: ${selectedCourse.title}`);
        }
      }

      console.log('œ… PrÉ©-gÉ©nÉ©ration terminÉ©e');
    } catch (error) {
      console.error('Erreur prÉ©-gÉ©nÉ©ration cours:', error);
    }
  },

  // VÉ©rification pÉ©riodique et gÉ©nÉ©ration automatique
  startDailyGeneration() {
    console.log('ðŸ”¥ DÉ©marrage de la gÉ©nÉ©ration automatique des cours quotidiens...');

    // PrÉ©-gÉ©nÉ©rer les cours au dÉ©marrage
    this.preGenerateUpcomingCourses();

    // VÉ©rifier toutes les heures
    setInterval(async () => {
      await this.generateDailyCourse();
      await this.preGenerateUpcomingCourses();
    }, 60 * 60 * 1000); // 1 heure
  }
};

