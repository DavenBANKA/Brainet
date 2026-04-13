import React, { useState } from 'react';
import { Search, HelpCircle, Book, MessageSquare, ArrowRight, Zap, Target, ShieldCheck } from 'lucide-react';
import PublicNav from '../components/PublicNav';
import PublicLegalStrip from '../components/PublicLegalStrip';
import SEO from '../components/SEO';
import './SolutionPages.css';

const HelpCenter = () => {
  const [searchQuery, setSearchQuery] = useState('');

  const faqs = [
    {
      question: "Comment se déroule un parcours de 30 jours ?",
      answer: "Chaque parcours est découpé en 30 modules quotidiens. L'IA Brainet analyse votre progression en temps réel pour ajuster la difficulté et le contenu du jour suivant."
    },
    {
      question: "Les certifications sont-elles reconnues ?",
      answer: "Nos certificats attestent de la maîtrise des compétences via des examens rigoureux audités par l'IA. Ils sont hautement valorisés par les organisations d'élite."
    },
    {
      question: "Puis-je changer de cours en cours de route ?",
      answer: "Oui, vous pouvez archiver votre progression actuelle et démarrer une nouvelle architecture de compétences à tout moment depuis votre tableau de bord."
    },
    {
      question: "Comment fonctionne l'assistance mentorale ?",
      answer: "L'assistant IA Brainet est disponible 24/7 dans votre interface d'apprentissage pour répondre à vos questions techniques ou pédagogiques instantanément."
    }
  ];

  return (
    <div className="info-page-pro">
      <SEO 
        title="Centre d'Aide"
        description="Trouvez des réponses à vos questions sur Brainet. Documentation, guides, FAQ et support pour vous accompagner dans votre parcours d'apprentissage."
        keywords="aide brainet, lebrainet, support, faq, documentation, guide utilisateur, assistance, help center, réseau social africain"
        url="https://www.lebrainet.com/help-center"
      />
      <PublicNav />

      {/* HELP HERO */}
      <header className="info-hero-hq">
        <div className="hq-bg-mask">
          <div className="hq-gradient-mask" style={{ background: 'var(--bg-tertiary)' }}></div>
        </div>
        <div className="container-hq">
          <div className="badge-hq-elite">
            <HelpCircle size={12} />
            <span>CENTRE D'AUDIT & SUPPORT</span>
          </div>
          <h1>Comment pouvons-nous <span>vous aider ?</span></h1>
          <div className="search-bar-hq">
            <Search size={20} className="search-icon" />
            <input
              type="text"
              placeholder="Rechercher une directive, un protocole ou un guide..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </div>
      </header>

      {/* KNOWLEDGE BASE GRID */}
      <section className="solution-content-hq">
        <div className="container-hq">
          <div className="quick-links-grid">
            <div className="quick-link-card">
              <div className="icon-wrapper"><Book size={24} /></div>
              <h3>Documentation</h3>
              <p>Guides officiels sur l'utilisation de la plateforme et l'IA.</p>
            </div>
            <div className="quick-link-card">
              <div className="icon-wrapper"><Target size={24} /></div>
              <h3>Parcours IA</h3>
              <p>Comprendre comment l'algorithme structure votre apprentissage.</p>
            </div>
            <div className="quick-link-card">
              <div className="icon-wrapper"><ShieldCheck size={24} /></div>
              <h3>Sécurité</h3>
              <p>Tout sur la protection de vos données et certificats cryptés.</p>
            </div>
            <div className="quick-link-card">
              <div className="icon-wrapper"><MessageSquare size={24} /></div>
              <h3>Contact Direct</h3>
              <p>Échangez avec nos conseillers académiques pour un support HQ.</p>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ SECTION */}
      <section className="faq-section">
        <div className="tag-pro" style={{ textAlign: 'center', display: 'block', marginBottom: '1rem' }}>QUESTIONS FRÉQUENTES</div>
        <h2>Directives <span style={{ background: 'linear-gradient(135deg, #002B67 0%, #1E40AF 100%)', WebkitBackgroundClip: 'text', backgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>Institutionnelles</span></h2>

        {faqs.map((faq, index) => (
          <div key={index} className="faq-item">
            <h3>{faq.question}</h3>
            <p>{faq.answer}</p>
          </div>
        ))}
      </section>

      <PublicLegalStrip />
    </div>
  );
};

export default HelpCenter;
