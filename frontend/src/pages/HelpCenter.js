import React, { useState } from 'react';
import PublicNav from '../components/PublicNav';
import PublicFooter from '../components/PublicFooter';
import './InfoPages.css';

const HelpCenter = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState('all');

  const categories = [
    { id: 'all', name: 'Tout', icon: '📚' },
    { id: 'getting-started', name: 'Démarrage', icon: '🚀' },
    { id: 'courses', name: 'Cours', icon: '📖' },
    { id: 'account', name: 'Compte', icon: '👤' },
    { id: 'payment', name: 'Paiement', icon: '💳' },
    { id: 'technical', name: 'Technique', icon: '⚙️' }
  ];

  const faqs = [
    {
      category: 'getting-started',
      question: "Comment créer un compte sur Intelli ?",
      answer: "Cliquez sur 'S'inscrire' en haut de la page, remplissez le formulaire avec vos informations et choisissez votre premier cours. C'est aussi simple que ça !"
    },
    {
      category: 'getting-started',
      question: "Comment choisir mon premier cours ?",
      answer: "Après l'inscription, vous serez dirigé vers la page de sélection de cours. Entrez le sujet qui vous intéresse et notre IA générera un cours personnalisé de 30 jours pour vous."
    },
    {
      category: 'courses',
      question: "Combien de temps dure un cours ?",
      answer: "Chaque cours dure 30 jours avec un module quotidien. Vous pouvez progresser à votre rythme, mais nous recommandons de suivre le planning quotidien pour de meilleurs résultats."
    },
    {
      category: 'courses',
      question: "Puis-je suivre plusieurs cours en même temps ?",
      answer: "Oui ! Vous pouvez vous inscrire à autant de cours que vous le souhaitez et les suivre en parallèle selon votre disponibilité."
    },
    {
      category: 'courses',
      question: "Comment fonctionnent les évaluations ?",
      answer: "Vous aurez 4 évaluations hebdomadaires (jours 7, 14, 21, 28) et un examen final. Votre note finale est calculée à 60% sur l'examen final et 40% sur la moyenne des évaluations."
    },
    {
      category: 'courses',
      question: "Qu'est-ce qu'un certificat et comment l'obtenir ?",
      answer: "Si vous obtenez une note finale de 60% ou plus, vous recevrez automatiquement un certificat officiel Intelli que vous pourrez télécharger et partager."
    },
    {
      category: 'account',
      question: "Comment modifier mes informations personnelles ?",
      answer: "Allez dans 'Paramètres' depuis votre dashboard, puis modifiez vos informations dans la section 'Profil'."
    },
    {
      category: 'account',
      question: "Comment changer mon mot de passe ?",
      answer: "Dans 'Paramètres', section 'Sécurité', vous pouvez modifier votre mot de passe en entrant l'ancien puis le nouveau."
    },
    {
      category: 'account',
      question: "Puis-je supprimer mon compte ?",
      answer: "Oui, dans 'Paramètres', section 'Compte', vous trouverez l'option pour supprimer définitivement votre compte. Cette action est irréversible."
    },
    {
      category: 'payment',
      question: "Intelli est-il gratuit ?",
      answer: "Oui ! Intelli est actuellement gratuit pour tous les utilisateurs. Nous pourrions introduire des fonctionnalités premium à l'avenir."
    },
    {
      category: 'technical',
      question: "Quels navigateurs sont supportés ?",
      answer: "Intelli fonctionne sur tous les navigateurs modernes : Chrome, Firefox, Safari, Edge. Nous recommandons d'utiliser la dernière version pour une expérience optimale."
    },
    {
      category: 'technical',
      question: "L'application est-elle disponible sur mobile ?",
      answer: "Actuellement, Intelli est optimisé pour desktop. Une version mobile est en développement et sera disponible prochainement."
    },
    {
      category: 'technical',
      question: "Que faire si je rencontre un bug ?",
      answer: "Contactez-nous via la page Contact avec une description détaillée du problème. Notre équipe technique vous répondra rapidement."
    }
  ];

  const filteredFaqs = activeCategory === 'all' 
    ? faqs 
    : faqs.filter(faq => faq.category === activeCategory);

  const searchedFaqs = searchQuery
    ? filteredFaqs.filter(faq => 
        faq.question.toLowerCase().includes(searchQuery.toLowerCase()) ||
        faq.answer.toLowerCase().includes(searchQuery.toLowerCase())
      )
    : filteredFaqs;

  return (
    <div className="info-page">
      <PublicNav />
      
      <div className="info-hero">
        <div className="info-hero-content">
          <h1>Centre d'aide</h1>
          <p>Trouvez rapidement les réponses à vos questions</p>
          <div className="help-search">
            <input
              type="text"
              placeholder="Rechercher une question..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </div>
      </div>

      <div className="info-content">
        <div className="help-categories">
          {categories.map(cat => (
            <button
              key={cat.id}
              className={`category-btn ${activeCategory === cat.id ? 'active' : ''}`}
              onClick={() => setActiveCategory(cat.id)}
            >
              <span className="category-icon">{cat.icon}</span>
              <span>{cat.name}</span>
            </button>
          ))}
        </div>

        <div className="faq-list">
          {searchedFaqs.map((faq, index) => (
            <details key={index} className="faq-item">
              <summary className="faq-question">{faq.question}</summary>
              <div className="faq-answer">{faq.answer}</div>
            </details>
          ))}
        </div>

        {searchedFaqs.length === 0 && (
          <div className="no-results">
            <p>Aucune question trouvée pour "{searchQuery}"</p>
            <p>Essayez avec d'autres mots-clés ou contactez notre support</p>
          </div>
        )}

        <section className="cta-section">
          <h2>Vous ne trouvez pas votre réponse ?</h2>
          <p>Notre équipe support est là pour vous aider</p>
          <button className="cta-button" onClick={() => window.location.href = '/contact'}>
            Contacter le support
          </button>
        </section>
      </div>

      <PublicFooter />
    </div>
  );
};

export default HelpCenter;
