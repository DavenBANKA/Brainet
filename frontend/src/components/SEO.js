import { Helmet } from 'react-helmet-async';

const SEO = ({ 
  title = 'Brainet', 
  description = 'Brainet - Le réseau social professionnel africain dédié à l\'apprentissage et à l\'excellence. Connectez-vous, apprenez et développez vos compétences avec l\'IA. Une alternative innovante aux réseaux sociaux traditionnels.',
  keywords = 'brainet, lebrainet, réseau social, afrique, social network, réseau africain, african social network, formation en ligne, intelligence artificielle, apprentissage, réseau social éducatif, certifications, cours IA, plateforme éducative africaine, e-learning afrique, facebook, linkedin, twitter, instagram, alternative linkedin, alternative facebook, réseau professionnel, plateforme sociale professionnelle, communauté en ligne, réseau social apprentissage, social media afrique, networking professionnel, réseau social formation, tiktok, snapchat, whatsapp',
  image = 'https://www.lebrainet.com/logo.png',
  url = 'https://www.lebrainet.com',
  type = 'website',
  author = 'Brainet',
  locale = 'fr_FR',
  schemaType = 'Organization'
}) => {
  const fullTitle = title === 'Brainet' ? title : `${title} | Brainet`;

  // Schema.org JSON-LD pour Organization
  const organizationSchema = {
    "@context": "https://schema.org",
    "@type": "Organization",
    "name": "Brainet",
    "alternateName": "Le Brainet",
    "url": "https://www.lebrainet.com",
    "logo": "https://www.lebrainet.com/logo.png",
    "description": "Réseau social professionnel africain dédié à l'apprentissage et à l'excellence avec intelligence artificielle",
    "foundingDate": "2024",
    "founders": [
      {
        "@type": "Person",
        "name": "Brainet Team"
      }
    ],
    "contactPoint": {
      "@type": "ContactPoint",
      "telephone": "+228-91-59-67-88",
      "contactType": "Customer Service",
      "email": "contact@lebrainet.com",
      "availableLanguage": ["French", "English"]
    },
    "sameAs": [
      "https://www.facebook.com/lebrainet",
      "https://www.twitter.com/lebrainet",
      "https://www.linkedin.com/company/lebrainet",
      "https://www.instagram.com/lebrainet"
    ],
    "address": {
      "@type": "PostalAddress",
      "addressCountry": "TG"
    }
  };

  // Schema.org JSON-LD pour WebSite
  const websiteSchema = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "name": "Brainet",
    "url": "https://www.lebrainet.com",
    "description": description,
    "publisher": {
      "@type": "Organization",
      "name": "Brainet",
      "logo": {
        "@type": "ImageObject",
        "url": "https://www.lebrainet.com/logo.png"
      }
    },
    "potentialAction": {
      "@type": "SearchAction",
      "target": "https://www.lebrainet.com/search?q={search_term_string}",
      "query-input": "required name=search_term_string"
    }
  };

  // Schema.org JSON-LD pour EducationalOrganization
  const educationalSchema = {
    "@context": "https://schema.org",
    "@type": "EducationalOrganization",
    "name": "Brainet",
    "url": "https://www.lebrainet.com",
    "logo": "https://www.lebrainet.com/logo.png",
    "description": "Plateforme d'apprentissage en ligne avec intelligence artificielle pour l'Afrique",
    "areaServed": "Worldwide",
    "hasOfferCatalog": {
      "@type": "OfferCatalog",
      "name": "Cours en ligne",
      "itemListElement": [
        {
          "@type": "Offer",
          "itemOffered": {
            "@type": "Course",
            "name": "Formations personnalisées par IA",
            "description": "Cours adaptatifs générés par intelligence artificielle"
          }
        }
      ]
    }
  };

  return (
    <Helmet>
  return (
    <Helmet>
      {/* Balises de base */}
      <title>{fullTitle}</title>
      <meta name="description" content={description} />
      <meta name="keywords" content={keywords} />
      <meta name="author" content={author} />
      <meta name="robots" content="index, follow" />
      <meta name="language" content="French" />
      
      {/* Open Graph / Facebook */}
      <meta property="og:type" content={type} />
      <meta property="og:url" content={url} />
      <meta property="og:title" content={fullTitle} />
      <meta property="og:description" content={description} />
      <meta property="og:image" content={image} />
      <meta property="og:image:secure_url" content={image} />
      <meta property="og:image:width" content="1200" />
      <meta property="og:image:height" content="630" />
      <meta property="og:image:alt" content={fullTitle} />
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
      <meta name="twitter:image" content={image} />
      <meta name="twitter:image:alt" content={fullTitle} />
      
      {/* LinkedIn */}
      <meta property="og:image:type" content="image/png" />
      
      {/* Canonical URL */}
      <link rel="canonical" href={url} />
      
      {/* Additional SEO */}
      <meta name="theme-color" content="#6366f1" />
      <meta name="apple-mobile-web-app-capable" content="yes" />
      <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
      
      {/* Schema.org JSON-LD - Organization */}
      <script type="application/ld+json">
        {JSON.stringify(organizationSchema)}
      </script>
      
      {/* Schema.org JSON-LD - WebSite */}
      <script type="application/ld+json">
        {JSON.stringify(websiteSchema)}
      </script>
      
      {/* Schema.org JSON-LD - EducationalOrganization */}
      <script type="application/ld+json">
        {JSON.stringify(educationalSchema)}
      </script>
    </Helmet>
  );
};

export default SEO;
