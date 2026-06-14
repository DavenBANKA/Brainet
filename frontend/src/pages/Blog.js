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
      title: "L'avenir des réseaux sociaux professionnels avec l'IA",
      excerpt: "Découvrez comment l'intelligence artificielle transforme les interactions sociales et crée des expériences de connexion personnalisées.",
      date: "15 Janvier 2026",
      category: "Innovation",
      readTime: "5 min"
    },
    {
      id: 2,
      title: "5 conseils pour développer votre réseau professionnel",
      excerpt: "Des stratégies éprouvées pour maximiser votre visibilité et bâtir des connexions authentiques sur Brainet.",
      date: "10 Janvier 2026",
      category: "Conseils",
      readTime: "7 min"
    },
    {
      id: 3,
      title: "Comment Brainet révolutionne les communautés en ligne",
      excerpt: "Plongez dans la technologie qui alimente notre plateforme et découvrez comment les communautés prennent vie.",
      date: "5 Janvier 2026",
      category: "Technologie",
      readTime: "6 min"
    },
    {
      id: 4,
      title: "Les réseaux sociaux professionnels : valeur et opportunités",
      excerpt: "Comprendre l'importance des réseaux sociaux professionnels dans le monde moderne et comment en tirer parti.",
      date: "1 Janvier 2026",
      category: "Carrière",
      readTime: "4 min"
    },
    {
      id: 5,
      title: "Témoignages : Ils ont transformé leur réseau avec Brainet",
      excerpt: "Des histoires inspirantes d'utilisateurs qui ont bâti des relations professionnelles solides grâce à notre plateforme.",
      date: "28 Décembre 2025",
      category: "Success Stories",
      readTime: "8 min"
    },
    {
      id: 6,
      title: "Les tendances des réseaux sociaux en 2026",
      excerpt: "Explorez les innovations qui façonnent l'avenir des réseaux sociaux professionnels cette année.",
      date: "20 Décembre 2025",
      category: "Tendances",
      readTime: "6 min"
    }
  ];

  return (
    <div className="info-page">
      <SEO 
        title="Blog"
        description="Blog Brainet : actualités, conseils et insights sur les réseaux sociaux professionnels, l'IA dans les interactions sociales, les communautés et les tendances digitales en Afrique."
        url="https://www.lebrainet.com/blog"
      />
      <PublicNav />

      <div className="info-hero">
        <div className="info-hero-content">
          <h1>Blog Brainet</h1>
          <p>Actualités, conseils et insights sur le réseau social professionnel</p>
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
                <button className="blog-read-more">Lire plus »</button>
              </div>
            </article>
          ))}
        </div>

        <section className="cta-section">
          <h2>Restez informé</h2>
          <p>Abonnez-vous à notre newsletter pour recevoir les derniers articles</p>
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
