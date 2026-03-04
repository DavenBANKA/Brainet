import React from 'react';
import { Helmet } from 'react-helmet-async';

const SEO = ({ 
  title = 'Brainet', 
  description = 'Brainet - Le réseau social professionnel africain dédié à l\'apprentissage et à l\'excellence. Connectez-vous, apprenez et développez vos compétences avec l\'IA. Une alternative innovante aux réseaux sociaux traditionnels.',
  keywords = 'brainet, lebrainet, réseau social, afrique, social network, réseau africain, african social network, formation en ligne, intelligence artificielle, apprentissage, réseau social éducatif, certifications, cours IA, plateforme éducative africaine, e-learning afrique, facebook, linkedin, twitter, instagram, alternative linkedin, alternative facebook, réseau professionnel, plateforme sociale professionnelle, communauté en ligne, réseau social apprentissage, social media afrique, networking professionnel, réseau social formation, tiktok, snapchat, whatsapp',
  image = 'https://www.lebrainet.com/logo.png',
  url = 'https://www.lebrainet.com',
  type = 'website'
}) => {
  const fullTitle = title === 'Brainet' ? title : `${title} | Brainet`;

  return (
    <Helmet>
      {/* Balises de base */}
      <title>{fullTitle}</title>
      <meta name="description" content={description} />
      <meta name="keywords" content={keywords} />
      
      {/* Open Graph / Facebook */}
      <meta property="og:type" content={type} />
      <meta property="og:url" content={url} />
      <meta property="og:title" content={fullTitle} />
      <meta property="og:description" content={description} />
      <meta property="og:image" content={image} />
      <meta property="og:site_name" content="Brainet" />
      
      {/* Twitter */}
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:url" content={url} />
      <meta name="twitter:title" content={fullTitle} />
      <meta name="twitter:description" content={description} />
      <meta name="twitter:image" content={image} />
      
      {/* Canonical URL */}
      <link rel="canonical" href={url} />
    </Helmet>
  );
};

export default SEO;
