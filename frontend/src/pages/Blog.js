import React from 'react';
import { useNavigate } from 'react-router-dom';
import PublicNav from '../components/PublicNav';
import PublicLegalStrip from '../components/PublicLegalStrip';
import SEO from '../components/SEO';
import './InfoPages.css';

const Blog = () => {
  const navigate = useNavigate();

  const blogPosts = [
    {
      id: 1,
      title: "L'avenir de l'apprentissage en ligne avec l'IA",
      excerpt: "Découvrez comment l'intelligence artificielle transforme l'éducation et crée des expériences d'apprentissage personnalisées.",
      date: "15 Janvier 2026",
      category: "Innovation",
      readTime: "5 min"
    },
    {
      id: 2,
      title: "5 conseils pour réussir votre formation en ligne",
      excerpt: "Des stratégies éprouvées pour maximiser votre apprentissage et atteindre vos objectifs de formation.",
      date: "10 Janvier 2026",
      category: "Conseils",
      readTime: "7 min"
    },
    {
      id: 3,
      title: "Comment Brainet génère des cours personnalisés",
      excerpt: "Plongez dans la technologie qui alimente notre plateforme et découvrez le processus de création de cours.",
      date: "5 Janvier 2026",
      category: "Technologie",
      readTime: "6 min"
    },
    {
      id: 4,
      title: "Les certifications en ligne : valeur et reconnaissance",
      excerpt: "Comprendre l'importance des certifications numériques dans le monde professionnel moderne.",
      date: "1 Janvier 2026",
      category: "Carrière",
      readTime: "4 min"
    },
    {
      id: 5,
      title: "Témoignages : Ils ont transformé leur carrière avec Brainet",
      excerpt: "Des histoires inspirantes d'étudiants qui ont atteint leurs objectifs professionnels gré¢ce é  notre plateforme.",
      date: "28 Décembre 2025",
      category: "Success Stories",
      readTime: "8 min"
    },
    {
      id: 6,
      title: "Les tendances de l'e-learning en 2026",
      excerpt: "Explorez les innovations qui façonnent l'avenir de l'éducation en ligne cette année.",
      date: "20 Décembre 2025",
      category: "Tendances",
      readTime: "6 min"
    }
  ];

  return (
    <div className="info-page">
      <SEO 
        title="Blog"
        description="Blog Brainet : actualités, conseils et insights sur l'apprentissage en ligne, l'IA dans l'éducation, les certifications et les tendances e-learning en Afrique."
        url="https://www.lebrainet.com/blog"
      />
      <PublicNav />

      <div className="info-hero">
        <div className="info-hero-content">
          <h1>Blog Brainet</h1>
          <p>Actualités, conseils et insights sur l'apprentissage en ligne</p>
        </div>
      </div>

      <div className="info-content">
        <div className="blog-grid">
          {blogPosts.map(post => (
            <article key={post.id} className="blog-card">
              <div className="blog-card-header">
                <span className="blog-category">{post.category}</span>
                <span className="blog-read-time">{post.readTime}</span>
              </div>
              <h3>{post.title}</h3>
              <p>{post.excerpt}</p>
              <div className="blog-card-footer">
                <span className="blog-date">{post.date}</span>
                <button className="blog-read-more">Lire plus ' '™</button>
              </div>
            </article>
          ))}
        </div>

        <section className="cta-section">
          <h2>Restez informé</h2>
          <p>Abonnez-vous é  notre newsletter pour recevoir les derniers articles</p>
          <div className="newsletter-form">
            <input type="email" placeholder="Votre email" />
            <button className="cta-button">S'abonner</button>
          </div>
        </section>
      </div>

      <PublicLegalStrip />
    </div>
  );
};

export default Blog;

