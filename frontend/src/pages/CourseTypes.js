import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Code,
  Palette,
  TrendingUp,
  Globe,
  Database,
  Smartphone,
  Brain,
  Shield,
  Search
} from 'lucide-react';
import './CourseTypes.css';

const CourseTypes = () => {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [dailyCourse, setDailyCourse] = useState(null);

  // Generate daily course based on current date - fetch from API with auto-refresh
  useEffect(() => {
    const fetchDailyCourse = async () => {
      try {
        const response = await fetch('http://localhost:3000/api/daily-course/today');
        const course = await response.json();
        
        // Ajouter les champs manquants avec des valeurs par défaut
        const today = new Date();
        const dayOfYear = Math.floor((today - new Date(today.getFullYear(), 0, 0)) / 86400000);
        const seed = dayOfYear;
        
        setDailyCourse({
          ...course,
          duration: '30 jours',
          students: 500 + (seed * 37) % 1500,
          rating: Math.min(4.5 + ((seed * 13) % 5) / 10, 5.0),
          isNew: true
        });
      } catch (error) {
        console.error('Erreur chargement cours du jour:', error);
        // Fallback en cas d'erreur
        setDailyCourse({
          title: 'Intelligence Artificielle Générative',
          description: 'Explorez GPT, DALL-E et créez vos propres applications d\'IA générative',
          level: 'Avancé',
          category: 'IA',
          duration: '30 jours',
          students: 1250,
          rating: 4.8,
          isNew: true
        });
      }
    };

    // Charger immédiatement
    fetchDailyCourse();

    // Rafraîchir toutes les 5 minutes pour détecter les nouveaux cours
    const interval = setInterval(fetchDailyCourse, 5 * 60 * 1000);

    // Nettoyer l'intervalle au démontage
    return () => clearInterval(interval);
  }, []);

  const courseCategories = [
    {
      id: 1,
      icon: <Code size={32} />,
      title: 'Développement Web',
      description: 'Apprenez à créer des sites et applications web modernes',
      courses: [
        'HTML, CSS & JavaScript',
        'React & Vue.js',
        'Node.js & Express',
        'Full Stack Development'
      ],
      color: '#667eea'
    },
    {
      id: 2,
      icon: <Smartphone size={32} />,
      title: 'Développement Mobile',
      description: 'Créez des applications mobiles pour iOS et Android',
      courses: [
        'React Native',
        'Flutter & Dart',
        'Swift pour iOS',
        'Kotlin pour Android'
      ],
      color: '#22c55e'
    },
    {
      id: 3,
      icon: <Database size={32} />,
      title: 'Data Science & IA',
      description: 'Maîtrisez l\'analyse de données et l\'intelligence artificielle',
      courses: [
        'Python pour Data Science',
        'Machine Learning',
        'Deep Learning',
        'Analyse de données'
      ],
      color: '#f59e0b'
    },
    {
      id: 4,
      icon: <Palette size={32} />,
      title: 'Design UI/UX',
      description: 'Concevez des interfaces utilisateur attrayantes et intuitives',
      courses: [
        'Principes de design',
        'Figma & Adobe XD',
        'Design System',
        'Prototypage'
      ],
      color: '#ec4899'
    },
    {
      id: 5,
      icon: <Shield size={32} />,
      title: 'Cybersécurité',
      description: 'Protégez les systèmes et données contre les menaces',
      courses: [
        'Sécurité réseau',
        'Ethical Hacking',
        'Cryptographie',
        'Sécurité applicative'
      ],
      color: '#ef4444'
    },
    {
      id: 6,
      icon: <TrendingUp size={32} />,
      title: 'Marketing Digital',
      description: 'Développez votre présence en ligne et boostez vos ventes',
      courses: [
        'SEO & SEA',
        'Social Media Marketing',
        'Content Marketing',
        'Analytics & Tracking'
      ],
      color: '#3b82f6'
    },
    {
      id: 7,
      icon: <Globe size={32} />,
      title: 'Cloud Computing',
      description: 'Déployez et gérez des applications dans le cloud',
      courses: [
        'AWS Fundamentals',
        'Azure & Google Cloud',
        'DevOps & CI/CD',
        'Kubernetes & Docker'
      ],
      color: '#8b5cf6'
    },
    {
      id: 8,
      icon: <Brain size={32} />,
      title: 'Soft Skills',
      description: 'Développez vos compétences personnelles et professionnelles',
      courses: [
        'Communication efficace',
        'Leadership',
        'Gestion du temps',
        'Travail en équipe'
      ],
      color: '#14b8a6'
    }
  ];

  const staticPopularCourses = [
    {
      title: 'Développement Web Full Stack',
      description: 'Maîtrisez le développement web de A à Z avec React, Node.js et MongoDB',
      duration: '30 jours',
      level: 'Intermédiaire',
      students: 1250,
      rating: 4.8,
      isNew: false
    },
    {
      title: 'Python pour Data Science',
      description: 'Analysez et visualisez des données avec Python, Pandas et Matplotlib',
      duration: '30 jours',
      level: 'Débutant',
      students: 980,
      rating: 4.9,
      isNew: false
    },
    {
      title: 'React Native - Applications Mobiles',
      description: 'Créez des applications mobiles cross-platform avec React Native',
      duration: '30 jours',
      level: 'Intermédiaire',
      students: 750,
      rating: 4.7,
      isNew: false
    }
  ];

  // Combine daily course with static courses
  const popularCourses = dailyCourse 
    ? [dailyCourse, ...staticPopularCourses]
    : staticPopularCourses;

  // Filter categories based on search query
  const filteredCategories = courseCategories.filter(category => {
    const query = searchQuery.toLowerCase();
    return (
      category.title.toLowerCase().includes(query) ||
      category.description.toLowerCase().includes(query) ||
      category.courses.some(course => course.toLowerCase().includes(query))
    );
  });

  // Filter popular courses based on search query
  const filteredPopularCourses = popularCourses.filter(course => {
    const query = searchQuery.toLowerCase();
    return (
      course.title.toLowerCase().includes(query) ||
      course.description.toLowerCase().includes(query) ||
      course.level.toLowerCase().includes(query) ||
      (course.category && course.category.toLowerCase().includes(query))
    );
  });

  return (
    <div className="course-types">
      <div className="page-header">
        <h1>Types de Cours</h1>
        <p>Explorez nos formations et trouvez celle qui correspond à vos objectifs</p>
      </div>

      {/* Search Bar */}
      <div className="search-section">
        <div className="search-bar">
          <Search size={20} />
          <input
            type="text"
            placeholder="Rechercher une formation..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          {searchQuery && (
            <button 
              className="clear-search"
              onClick={() => setSearchQuery('')}
              aria-label="Effacer la recherche"
            >
              ✕
            </button>
          )}
        </div>
        {searchQuery && (
          <p className="search-results-count">
            {filteredCategories.length + filteredPopularCourses.length} résultat(s) trouvé(s)
          </p>
        )}
      </div>

      {/* Popular Courses */}
      {filteredPopularCourses.length > 0 && (
        <section className="popular-section">
          <h2>Formations Populaires</h2>
          <div className="popular-grid">
            {filteredPopularCourses.map((course, index) => (
              <div key={index} className="popular-card">
                <div className="popular-card-header">
                  <span className="level-badge">{course.level}</span>
                  <div className="badges-group">
                    {course.isNew && <span className="new-badge">🔥 Nouveau aujourd'hui</span>}
                    {course.rating && (
                      <span className="rating">
                        ⭐ {course.rating.toFixed(1)}
                      </span>
                    )}
                  </div>
                </div>
                <h3>{course.title}</h3>
                <p>{course.description}</p>
                <div className="popular-card-footer">
                  <div className="course-meta">
                    <span>📅 {course.duration}</span>
                    <span>👥 {course.students} étudiants</span>
                  </div>
                  <button
                    className="btn-primary"
                    onClick={() => navigate('/choose-course')}
                  >
                    Commencer
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Categories */}
      {filteredCategories.length > 0 && (
        <section className="categories-section">
          <h2>Catégories de Formations</h2>
          <div className="categories-grid">
            {filteredCategories.map((category) => (
              <div
                key={category.id}
                className="category-card"
                style={{ '--category-color': category.color }}
              >
                <div className="category-icon" style={{ color: category.color }}>
                  {category.icon}
                </div>
                <h3>{category.title}</h3>
                <p>{category.description}</p>
                <ul className="course-list">
                  {category.courses.map((course, index) => (
                    <li key={index}>{course}</li>
                  ))}
                </ul>
                <button
                  className="btn-explore"
                  onClick={() => navigate('/choose-course')}
                >
                  Explorer
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* No Results */}
      {searchQuery && filteredCategories.length === 0 && filteredPopularCourses.length === 0 && (
        <div className="no-results">
          <Search size={48} />
          <h3>Aucun résultat trouvé</h3>
          <p>Essayez avec d'autres mots-clés comme "web", "python", "design"...</p>
          <button 
            className="btn-primary"
            onClick={() => setSearchQuery('')}
          >
            Voir toutes les formations
          </button>
        </div>
      )}

      {/* CTA Section */}
      {!searchQuery && (
        <section className="cta-section">
          <div className="cta-content">
            <h2>Prêt à commencer votre formation ?</h2>
            <p>
              Rejoignez des milliers d'étudiants qui développent leurs compétences
              avec nos formations de 30 jours
            </p>
            <button
              className="btn-cta"
              onClick={() => navigate('/choose-course')}
            >
              Choisir une formation
            </button>
          </div>
        </section>
      )}
    </div>
  );
};

export default CourseTypes;
