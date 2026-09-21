import { Helmet } from 'react-helmet-async';

const SEO = ({ 
  title = 'Brainet', 
  description = 'Brainet est le réseau social professionnel africain de nouvelle génération. Connectez-vous, échangez et développez votre réseau avec des professionnels du monde entier.', 
  keywords = 'brainet, lebrainet, réseau social, afrique, social network, réseau africain, african social network, réseau professionnel, communauté en ligne, plateforme sociale professionnelle, networking professionnel, social media afrique',
  image = 'https://www.lebrainet.com/blo.png',
  url = 'https://www.lebrainet.com',
  type = 'website',
  author = 'Brainet',
  locale = 'fr_FR',
  schema = null,
  publishedTime = null,
  modifiedTime = null
}) => {
  const pageTitle = title && String(title).trim() ? String(title).trim() : 'Brainet';
  const fullTitle = pageTitle === 'Brainet' ? 'Brainet — Le réseau social professionnel africain' : `${pageTitle} | Brainet`;
  
  // S'assurer que l'image est une URL complète
  const fullImageUrl = image.startsWith('http') ? image : `https://www.lebrainet.com${image}`;
  
  // Déterminer le type d'image pour Open Graph
  const imageType = fullImageUrl.endsWith('.png') ? 'image/png' : 
                    fullImageUrl.endsWith('.jpg') || fullImageUrl.endsWith('.jpeg') ? 'image/jpeg' : 
                    'image/png';

  // JSON-LD de base pour l'organisation
  const defaultSchema = {
    "@context": "https://schema.org",
    "@type": "Organization",
    "name": "Brainet",
    "url": "https://www.lebrainet.com",
    "logo": "https://www.lebrainet.com/logo.png",
    "sameAs": [
      "https://twitter.com/lebrainet",
      "https://www.facebook.com/lebrainet",
      "https://www.linkedin.com/company/lebrainet",
      "https://www.instagram.com/lebrainet"
    ],
    "description": description
  };

  // Article published/modified time tags
  const _articleTags = (type === 'article' && (publishedTime || modifiedTime)) ? `
    ${publishedTime ? `<meta property="article:published_time" content="${publishedTime}" />` : ''}
    ${modifiedTime ? `<meta property="article:modified_time" content="${modifiedTime}" />` : ''}
  ` : '';

  return (
    <Helmet>
      <title>{fullTitle}</title>
      <meta name="description" content={description} />
      <meta name="keywords" content={keywords} />
      <meta name="author" content={author} />
      <meta name="robots" content="index, follow" />
      <meta name="language" content="French" />
      
      {/* Canonical URL */}
      <link rel="canonical" href={url} />
      
      {/* Open Graph / Facebook */}
      <meta property="og:type" content={type} />
      <meta property="og:url" content={url} />
      <meta property="og:title" content={fullTitle} />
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
      <meta name="twitter:title" content={fullTitle} />
      <meta name="twitter:description" content={description} />
      <meta name="twitter:image" content={fullImageUrl} />
      <meta name="twitter:image:alt" content={pageTitle} />
      
      {/* WhatsApp / Telegram specific */}
      <meta property="og:image:width" content="1200" />
      <meta property="og:image:height" content="630" />
      
      {/* Theme & PWA */}
      <meta name="theme-color" content="#6366f1" />
      <meta name="apple-mobile-web-app-capable" content="yes" />
      <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />

      {/* Structured Data */}
      <script type="application/ld+json">
        {JSON.stringify(schema || defaultSchema)}
      </script>
    </Helmet>
  );
};

export default SEO;
