// Service de génération automatique des cours quotidiens pour la page "Types de cours"
import { supabase } from '../config/supabase.js';

export const dailyCourseGenerator = {
  // Pool massif de sujets de cours dans tous les domaines
  courseTopics: [
    // Tech & Programming
    { title: 'Blockchain et Cryptomonnaies', description: 'Découvrez la technologie blockchain, créez des smart contracts et comprenez l\'écosystème crypto', level: 'Intermédiaire', category: 'Technologie' },
    { title: 'Intelligence Artificielle Générative', description: 'Explorez GPT, DALL-E et créez vos propres applications d\'IA générative', level: 'Avancé', category: 'IA' },
    { title: 'Cybersécurité Éthique', description: 'Apprenez le pentesting, la sécurité réseau et protégez les systèmes informatiques', level: 'Avancé', category: 'Sécurité' },
    { title: 'Développement de Jeux Vidéo', description: 'Créez vos propres jeux avec Unity et C#, de l\'idée à la publication', level: 'Intermédiaire', category: 'Développement' },
    { title: 'Architecture Cloud AWS', description: 'Concevez et déployez des infrastructures cloud scalables et sécurisées sur AWS', level: 'Avancé', category: 'Cloud' },
    { title: 'Automatisation avec Python', description: 'Automatisez vos tâches quotidiennes avec Python, Selenium et les APIs', level: 'Intermédiaire', category: 'Développement' },
    { title: 'Réalité Virtuelle et AR', description: 'Développez des expériences immersives en VR et réalité augmentée', level: 'Avancé', category: 'Technologie' },
    { title: 'IoT et Objets Connectés', description: 'Créez vos propres objets connectés avec Arduino, Raspberry Pi et les capteurs', level: 'Intermédiaire', category: 'Technologie' },
    { title: 'Quantum Computing Basics', description: 'Introduction to quantum computing, qubits, and quantum algorithms', level: 'Avancé', category: 'Technology' },
    { title: 'Rust Programming Language', description: 'Master systems programming with Rust for performance and safety', level: 'Avancé', category: 'Development' },
    { title: 'GraphQL API Development', description: 'Build modern APIs with GraphQL, Apollo, and best practices', level: 'Intermédiaire', category: 'Development' },
    { title: 'Kubernetes & Microservices', description: 'Deploy and orchestrate containerized applications at scale', level: 'Avancé', category: 'DevOps' },
    
    // Creative & Design
    { title: 'Photographie Professionnelle', description: 'Maîtrisez les techniques de photographie, la composition et le post-traitement', level: 'Débutant', category: 'Créativité' },
    { title: 'Montage Vidéo avec Premiere Pro', description: 'Créez des vidéos professionnelles pour YouTube, TikTok et les réseaux sociaux', level: 'Débutant', category: 'Créativité' },
    { title: 'Animation 3D avec Blender', description: 'Créez des animations 3D professionnelles pour le cinéma et les jeux', level: 'Intermédiaire', category: 'Créativité' },
    { title: 'Illustration Digitale', description: 'Créez des illustrations professionnelles avec Procreate et Adobe Illustrator', level: 'Débutant', category: 'Créativité' },
    { title: 'Motion Design & After Effects', description: 'Créez des animations graphiques époustouflantes pour la vidéo et le web', level: 'Intermédiaire', category: 'Créativité' },
    { title: 'Character Design for Games', description: 'Learn to create compelling game characters from concept to final art', level: 'Intermédiaire', category: 'Design' },
    { title: 'Typography & Lettering', description: 'Master the art of typography and hand lettering for branding', level: 'Débutant', category: 'Design' },
    
    // Business & Finance
    { title: 'Trading et Analyse Technique', description: 'Apprenez à trader sur les marchés financiers avec des stratégies éprouvées', level: 'Intermédiaire', category: 'Finance' },
    { title: 'Création d\'Entreprise', description: 'De l\'idée au lancement : créez et développez votre startup avec succès', level: 'Débutant', category: 'Business' },
    { title: 'Marketing Digital Avancé', description: 'SEO, SEA, Social Media : maîtrisez tous les leviers du marketing digital', level: 'Intermédiaire', category: 'Marketing' },
    { title: 'Investissement Immobilier', description: 'Stratégies d\'investissement immobilier pour générer des revenus passifs', level: 'Intermédiaire', category: 'Finance' },
    { title: 'E-commerce & Dropshipping', description: 'Lancez votre boutique en ligne rentable avec Shopify et les meilleures pratiques', level: 'Débutant', category: 'Business' },
    { title: 'Personal Branding', description: 'Construisez votre marque personnelle et devenez une autorité dans votre domaine', level: 'Débutant', category: 'Marketing' },
    { title: 'Négociation et Vente', description: 'Techniques avancées de négociation et closing pour augmenter vos ventes', level: 'Intermédiaire', category: 'Business' },
    { title: 'Gestion de Projet Agile', description: 'Scrum, Kanban : gérez vos projets avec les méthodes agiles', level: 'Intermédiaire', category: 'Management' },
    
    // Health & Wellness
    { title: 'Nutrition et Diététique', description: 'Comprenez la nutrition, créez des plans alimentaires équilibrés et sains', level: 'Débutant', category: 'Santé' },
    { title: 'Yoga et Méditation', description: 'Pratiquez le yoga, la méditation et trouvez l\'équilibre corps-esprit', level: 'Débutant', category: 'Bien-être' },
    { title: 'Musculation et Fitness', description: 'Programmes d\'entraînement pour développer votre masse musculaire et votre force', level: 'Débutant', category: 'Sport' },
    { title: 'Psychologie Positive', description: 'Développez votre bonheur, votre résilience et votre bien-être mental', level: 'Débutant', category: 'Développement Personnel' },
    { title: 'Sommeil et Récupération', description: 'Optimisez votre sommeil pour une meilleure santé et performance', level: 'Débutant', category: 'Santé' },
    
    // Languages
    { title: 'Anglais des Affaires', description: 'Maîtrisez l\'anglais professionnel pour réussir dans le monde des affaires', level: 'Intermédiaire', category: 'Langues' },
    { title: 'Espagnol Conversationnel', description: 'Parlez espagnol couramment avec des conversations pratiques quotidiennes', level: 'Débutant', category: 'Langues' },
    { title: 'Japonais pour Débutants', description: 'Apprenez les bases du japonais : hiragana, katakana et conversations simples', level: 'Débutant', category: 'Langues' },
    { title: 'Mandarin Chinese Essentials', description: 'Learn Mandarin Chinese from scratch with practical conversations', level: 'Débutant', category: 'Languages' },
    { title: 'German for Business', description: 'Master business German for professional success in German-speaking markets', level: 'Intermédiaire', category: 'Languages' },
    
    // Soft Skills
    { title: 'Prise de Parole en Public', description: 'Devenez un orateur captivant et surmontez votre peur de parler en public', level: 'Débutant', category: 'Communication' },
    { title: 'Leadership et Management', description: 'Développez vos compétences de leader et managez des équipes performantes', level: 'Intermédiaire', category: 'Management' },
    { title: 'Gestion du Temps', description: 'Techniques de productivité pour accomplir plus en moins de temps', level: 'Débutant', category: 'Productivité' },
    { title: 'Intelligence Émotionnelle', description: 'Développez votre QE pour de meilleures relations personnelles et professionnelles', level: 'Débutant', category: 'Développement Personnel' },
    { title: 'Pensée Critique', description: 'Développez votre esprit critique et prenez de meilleures décisions', level: 'Intermédiaire', category: 'Développement Personnel' },
    
    // Science & Tech
    { title: 'Astrophysique pour Tous', description: 'Explorez l\'univers, les trous noirs et les mystères du cosmos', level: 'Débutant', category: 'Science' },
    { title: 'Biologie Moléculaire', description: 'Comprenez l\'ADN, les gènes et les mécanismes de la vie au niveau moléculaire', level: 'Avancé', category: 'Science' },
    { title: 'Chimie Organique', description: 'Maîtrisez les réactions organiques et la synthèse de molécules complexes', level: 'Avancé', category: 'Science' },
    { title: 'Neurosciences Cognitives', description: 'Découvrez comment fonctionne le cerveau et la cognition humaine', level: 'Intermédiaire', category: 'Science' },
    
    // Arts & Crafts
    { title: 'Poterie et Céramique', description: 'Créez vos propres pièces en céramique du tournage à l\'émaillage', level: 'Débutant', category: 'Artisanat' },
    { title: 'Couture et Mode', description: 'Créez vos propres vêtements et accessoires de mode', level: 'Débutant', category: 'Artisanat' },
    { title: 'Menuiserie et Ébénisterie', description: 'Fabriquez vos propres meubles en bois avec des techniques professionnelles', level: 'Intermédiaire', category: 'Artisanat' },
    { title: 'Calligraphie Moderne', description: 'Maîtrisez l\'art de la belle écriture avec différents styles de calligraphie', level: 'Débutant', category: 'Art' },
    
    // Gaming & Esports
    { title: 'Stratégie League of Legends', description: 'Améliorez votre gameplay et grimpez les rangs avec des stratégies pro', level: 'Intermédiaire', category: 'Gaming' },
    { title: 'Streaming sur Twitch', description: 'Lancez votre chaîne Twitch et construisez une communauté engagée', level: 'Débutant', category: 'Gaming' },
    { title: 'Game Design Fundamentals', description: 'Learn the principles of game design and create engaging gameplay', level: 'Intermédiaire', category: 'Gaming' },
    
    // Legal & Compliance
    { title: 'Droit du Travail', description: 'Comprenez vos droits et obligations en tant qu\'employé ou employeur', level: 'Intermédiaire', category: 'Juridique' },
    { title: 'RGPD et Protection des Données', description: 'Maîtrisez le RGPD et assurez la conformité de votre entreprise', level: 'Intermédiaire', category: 'Juridique' },
    { title: 'Propriété Intellectuelle', description: 'Protégez vos créations : brevets, marques et droits d\'auteur', level: 'Intermédiaire', category: 'Juridique' },
    
    // Sustainability
    { title: 'Permaculture et Jardinage', description: 'Créez votre jardin en permaculture pour une production durable', level: 'Débutant', category: 'Écologie' },
    { title: 'Énergie Renouvelable', description: 'Comprenez les technologies solaires, éoliennes et leur installation', level: 'Intermédiaire', category: 'Écologie' },
    { title: 'Zéro Déchet', description: 'Adoptez un mode de vie zéro déchet et réduisez votre impact environnemental', level: 'Débutant', category: 'Écologie' },
    
    // Emerging Tech
    { title: 'Web3 et Métavers', description: 'Explorez le Web3, les NFTs et construisez dans le métavers', level: 'Avancé', category: 'Technologie' },
    { title: 'Biotechnologie', description: 'Découvrez CRISPR, l\'édition génétique et les biotechnologies du futur', level: 'Avancé', category: 'Science' },
    { title: 'Nanotechnologie', description: 'Explorez le monde de l\'infiniment petit et ses applications révolutionnaires', level: 'Avancé', category: 'Science' },
    { title: 'Robotique et Automatisation', description: 'Construisez et programmez des robots pour l\'industrie et la maison', level: 'Avancé', category: 'Technologie' }
  ],

  // Générer le cours du jour basé sur la date
  async generateDailyCourse() {
    const today = new Date();
    const dateString = today.toISOString().split('T')[0]; // Format: YYYY-MM-DD
    
    // Vérifier si le cours du jour existe déjà
    const { data: existingCourse } = await supabase
      .from('daily_featured_courses')
      .select('*')
      .eq('featured_date', dateString)
      .single();

    if (existingCourse) {
      console.log(`✅ Cours du jour déjà existant : ${existingCourse.title}`);
      return existingCourse;
    }

    // Calculer l'index basé sur le jour de l'année
    const dayOfYear = Math.floor((today - new Date(today.getFullYear(), 0, 0)) / 86400000);
    const courseIndex = dayOfYear % this.courseTopics.length;
    const selectedCourse = this.courseTopics[courseIndex];

    // Créer le cours du jour dans la base de données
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
      console.error('❌ Erreur création cours du jour:', error);
      return selectedCourse; // Retourner quand même le cours
    }

    console.log(`🔥 Nouveau cours du jour créé : ${newCourse.title}`);
    return newCourse;
  },

  // Récupérer le cours du jour (génère si nécessaire)
  async getTodaysCourse() {
    const today = new Date();
    const dateString = today.toISOString().split('T')[0];

    const { data: course } = await supabase
      .from('daily_featured_courses')
      .select('*')
      .eq('featured_date', dateString)
      .single();

    if (course) {
      return course;
    }

    // Si pas de cours, le générer automatiquement
    return await this.generateDailyCourse();
  },

  // Pré-générer les cours pour les 7 prochains jours
  async preGenerateUpcomingCourses() {
    console.log('📅 Pré-génération des cours pour les 7 prochains jours...');
    
    for (let i = 0; i <= 7; i++) {
      const futureDate = new Date();
      futureDate.setDate(futureDate.getDate() + i);
      const dateString = futureDate.toISOString().split('T')[0];
      
      // Vérifier si le cours existe déjà
      const { data: existingCourse } = await supabase
        .from('daily_featured_courses')
        .select('id')
        .eq('featured_date', dateString)
        .single();

      if (!existingCourse) {
        // Calculer l'index pour cette date
        const dayOfYear = Math.floor((futureDate - new Date(futureDate.getFullYear(), 0, 0)) / 86400000);
        const courseIndex = dayOfYear % this.courseTopics.length;
        const selectedCourse = this.courseTopics[courseIndex];

        // Créer le cours
        await supabase
          .from('daily_featured_courses')
          .insert({
            featured_date: dateString,
            title: selectedCourse.title,
            description: selectedCourse.description,
            level: selectedCourse.level,
            category: selectedCourse.category
          });

        console.log(`✅ Cours pré-généré pour ${dateString}: ${selectedCourse.title}`);
      }
    }
    
    console.log('✅ Pré-génération terminée');
  },

  // Vérification périodique et génération automatique
  startDailyGeneration() {
    console.log('🔥 Démarrage de la génération automatique des cours quotidiens...');
    
    // Pré-générer les cours au démarrage
    this.preGenerateUpcomingCourses();

    // Vérifier toutes les heures
    setInterval(async () => {
      await this.generateDailyCourse();
      await this.preGenerateUpcomingCourses();
    }, 60 * 60 * 1000); // 1 heure
  }
};
