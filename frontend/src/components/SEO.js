import { Helmet } from 'react-helmet-async';

const SEO = ({ 
  title = 'Brainet', 
  description = 'Brainet - Le réseau social professionnel africain dédié à l apprentissage et à l excellence. Connectez-vous, apprenez et développez vos compétences avec l IA.',
  keywords = 'brainet, lebrainet, réseau social, afrique, social network, réseau africain, african social network, formation en ligne, intelligence artificielle, apprentissage, réseau social éducatif, certifications, cours IA, plateforme éducative africaine, e-learning afrique, facebook, linkedin, twitter, instagram, alternative linkedin, alternative facebook, réseau professionnel, plateforme sociale professionnelle, communauté en ligne, réseau social apprentissage, social media afrique, networking professionnel, réseau social formation, tiktok, snapchat, whatsapp',
  image = 'https://www.lebrainet.com/logo.png',
  url = 'https://www.lebrainet.com',
  type = 'website',
  author = 'Brainet',
  locale = 'fr_FR'
}) => {
  const pageTitle = title && String(title).trim() ? String(title).trim() : 'Brainet';
  const fullTitle = pageTitle === 'Brainet' ? 'Brainet' : `${pageTitle} | Brainet`;
  
  // S'assurer que l'image est une URL complète
  const fullImageUrl = image.startsWith('http') ? image : `https://www.lebrainet.com${image}`;
  
  // Déterminer le type d'image pour Open Graph
  const imageType = fullImageUrl.endsWith('.png') ? 'image/png' : 
                    fullImageUrl.endsWith('.jpg') || fullImageUrl.endsWith('.jpeg') ? 'image/jpeg' : 
                    'image/png';

  return (
    <Helmet>
      <title>{pageTitle === 'Brainet' ? 'Brainet' : fullTitle}</title>
      <meta name="description" content={description} />
      <meta name="keywords" content={keywords} />
      <meta name="author" content={author} />
      <meta name="robots" content="index, follow" />
      <meta name="language" content="French" />
      
      {/* Open Graph / Facebook */}
      <meta property="og:type" content={type} />
      <meta property="og:url" content={url} />
      <meta property="og:title" content={pageTitle === 'Brainet' ? 'Brainet' : fullTitle} />
      <meta property="og:description" content={description} />
      <meta property="og:image" content={fullImageUrl} />
      <meta property="og:image:secure_url" content={fullImageUrl} />
      <meta property="og:image:type" content={imageType} />
      <meta property="og:image:width" content="1200" />
      <meta property="og:image:height" content="630" />
      <meta property="og:image:alt" content={pageTitle} />
      <meta property="og:site_name" content="Brainet" />
      <meta property="og:locale" content={locale} />
      <meta property="og:locale:alternate" content="en_US" />
      
      {/* Twitter Card */}
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:site" content="@lebrainet" />
      <meta name="twitter:creator" content="@lebrainet" />
      <meta name="twitter:url" content={url} />
      <meta name="twitter:title" content={pageTitle === 'Brainet' ? 'Brainet' : fullTitle} />
      <meta name="twitter:description" content={description} />
      <meta name="twitter:image" content={fullImageUrl} />
      <meta name="twitter:image:alt" content={pageTitle} />
      
      {/* WhatsApp / Telegram */}
      <meta property="og:image:width" content="1200" />
      <meta property="og:image:height" content="630" />
      
      <link rel="canonical" href={url} />
      
      <meta name="theme-color" content="#6366f1" />
      <meta name="apple-mobile-web-app-capable" content="yes" />
      <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
    </Helmet>
  );
};

export default SEO;
