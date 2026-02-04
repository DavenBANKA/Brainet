import React, { useState } from 'react';
import { Search, HelpCircle, Book, MessageSquare, ArrowRight, Zap, Target, ShieldCheck } from 'lucide-react';
import PublicNav from '../components/PublicNav';
import PublicFooter from '../components/PublicFooter';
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
      answer: "Nos certificats attestent de la maé®trise des compétences via des examens rigoureux audités par l'IA. Ils sont hautement valorisés par les organisations d'élite."
    },
    {
      question: "Puis-je changer de cours en cours de route ?",
      answer: "Oui, vous pouvez archiver votre progression actuelle et démarrer une nouvelle architecture de compétences é  tout moment depuis votre tableau de bord."
    },
    {
      question: "Comment fonctionne l'assistance mentorale ?",
      answer: "L'assistant IA Brainet est disponible 24/7 dans votre interface d'apprentissage pour répondre é  vos questions techniques ou pédagogiques instantanément."
    }
  ];

  return (
    <div className="info-page-pro">
      <PublicNav />

      {/* 'º HELP HERO */}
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

      {/* 🏗️ KNOWLEDGE BASE GRID */}
      <section className="strategy-section-hq">
        <div className="container-hq">
          <div className="bento-matrix-pro" style={{ gridTemplateRows: 'auto' }}>
            <div className="bm-card">
              <div className="icon-badge-pro blue"><Book size={24} /></div>
              <h4>Documentation</h4>
              <p>Guides officiels sur l'utilisation de la plateforme et l'IA.</p>
              <button className="btn-text-only">Consulter <ArrowRight size={14} /></button>
            </div>
            <div className="bm-card">
              <div className="icon-badge-pro purple"><Target size={24} /></div>
              <h4>Parcours IA</h4>
              <p>Comprendre comment l'algorithme structure votre apprentissage.</p>
              <button className="btn-text-only">Consulter <ArrowRight size={14} /></button>
            </div>
            <div className="bm-card">
              <div className="icon-badge-pro orange"><ShieldCheck size={24} /></div>
              <h4>Sécurité</h4>
              <p>Tout sur la protection de vos données et certificats cryptés.</p>
              <button className="btn-text-only">Consulter <ArrowRight size={14} /></button>
            </div>
            <div className="bm-card">
              <div className="icon-badge-pro green"><MessageSquare size={24} /></div>
              <h4>Contact Direct</h4>
              <p>échangez avec nos conseillers académiques pour un support HQ.</p>
              <button className="btn-text-only">Consulter <ArrowRight size={14} /></button>
            </div>
          </div>
        </div>
      </section>

      {/* 'œÅ“ FAQ ACCORDION */}
      <section className="content-section-hq" style={{ background: 'var(--bg-tertiary)' }}>
        <div className="container-hq">
          <div className="legal-matrix-hq">
            <div className="tag-pro text-center">QUESTIONS FRéQUENTES</div>
            <h2 className="text-center" style={{ marginBottom: '4rem' }}>Directives <span>Institutionnelles</span></h2>

            {faqs.map((faq, index) => (
              <div key={index} className="legal-card-pro" style={{ padding: '2.5rem', marginBottom: '1.5rem' }}>
                <h3 style={{ fontSize: '1.25rem', marginBottom: '1rem', display: 'flex', gap: '1rem', alignItems: 'center' }}>
                  <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: 'var(--accent-primary)' }}></div>
                  {faq.question}
                </h3>
                <p style={{ margin: 0, paddingLeft: '2rem' }}>{faq.answer}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <PublicFooter />

      {/* Internal Custom CSS for search bar */}
      <style>{`
        .search-bar-hq {
           max-width: 700px;
           margin: 3rem auto 0;
           position: relative;
           background: white;
           border: 1px solid var(--border-light);
           border-radius: 1.5rem;
           display: flex;
           align-items: center;
           padding: 0 1.5rem;
           box-shadow: var(--shadow-md);
        }
        .search-bar-hq input {
           width: 100%;
           height: 70px;
           border: none;
           outline: none;
           font-size: 1.125rem;
           padding-left: 1rem;
           font-family: inherit;
        }
        .search-icon { color: var(--text-muted); }
      `}</style>
    </div>
  );
};

export default HelpCenter;

