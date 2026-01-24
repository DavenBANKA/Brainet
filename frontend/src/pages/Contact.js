import React, { useState } from 'react';
import PublicNav from '../components/PublicNav';
import PublicFooter from '../components/PublicFooter';
import './InfoPages.css';

const Contact = () => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    subject: '',
    message: ''
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    alert('Message envoyé ! Nous vous répondrons dans les plus brefs délais.');
    setFormData({ name: '', email: '', subject: '', message: '' });
  };

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  return (
    <div className="info-page">
      <PublicNav />
      
      <div className="info-hero">
        <div className="info-hero-content">
          <h1>Contactez-nous</h1>
          <p>Notre équipe est là pour répondre à toutes vos questions</p>
        </div>
      </div>

      <div className="info-content">
        <div className="contact-container">
          <div className="contact-info">
            <h2>Informations de contact</h2>
            
            <div className="contact-method">
              <div className="contact-icon">📧</div>
              <div>
                <h3>Email</h3>
                <a href="mailto:lyondaven@gmail.com">lyondaven@gmail.com</a>
                <a href="mailto:lionesspretty7@gmail.com">lionesspretty7@gmail.com</a>
              </div>
            </div>

            <div className="contact-method">
              <div className="contact-icon">📱</div>
              <div>
                <h3>Téléphone</h3>
                <a href="tel:+22891596788">+228 91 59 67 88</a>
              </div>
            </div>

            <div className="contact-method">
              <div className="contact-icon">⏰</div>
              <div>
                <h3>Horaires</h3>
                <p>Lundi - Vendredi : 9h - 18h</p>
                <p>Weekend : 10h - 16h</p>
              </div>
            </div>

            <div className="contact-method">
              <div className="contact-icon">🌍</div>
              <div>
                <h3>Localisation</h3>
                <p>Service disponible partout dans le monde</p>
              </div>
            </div>
          </div>

          <div className="contact-form-container">
            <h2>Envoyez-nous un message</h2>
            <form onSubmit={handleSubmit} className="contact-form">
              <div className="form-group">
                <label htmlFor="name">Nom complet</label>
                <input
                  type="text"
                  id="name"
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  required
                  placeholder="Votre nom"
                />
              </div>

              <div className="form-group">
                <label htmlFor="email">Email</label>
                <input
                  type="email"
                  id="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  required
                  placeholder="votre@email.com"
                />
              </div>

              <div className="form-group">
                <label htmlFor="subject">Sujet</label>
                <input
                  type="text"
                  id="subject"
                  name="subject"
                  value={formData.subject}
                  onChange={handleChange}
                  required
                  placeholder="Sujet de votre message"
                />
              </div>

              <div className="form-group">
                <label htmlFor="message">Message</label>
                <textarea
                  id="message"
                  name="message"
                  value={formData.message}
                  onChange={handleChange}
                  required
                  rows="6"
                  placeholder="Décrivez votre demande..."
                ></textarea>
              </div>

              <button type="submit" className="submit-button">
                Envoyer le message
              </button>
            </form>
          </div>
        </div>
      </div>

      <PublicFooter />
    </div>
  );
};

export default Contact;
