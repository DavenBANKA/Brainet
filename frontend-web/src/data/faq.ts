export type FaqCategoryId =
  | 'compte'
  | 'badge'
  | 'parrainage'
  | 'confidentialite'
  | 'cookies'
  | 'securite'
  | 'communaute'
  | 'propriete'

export type FaqTable = {
  headers: string[]
  rows: string[][]
}

export type FaqItem = {
  id: string
  category: FaqCategoryId
  question: string
  answer: string
  bullets?: string[]
  table?: FaqTable
  note?: string
  source: string
  docId: string
  featured?: boolean
  keywords: string[]
}

export type FaqCategory = {
  id: FaqCategoryId
  title: string
  shortTitle: string
  description: string
  icon:
    | 'compass'
    | 'badge-check'
    | 'gift'
    | 'lock'
    | 'cookie'
    | 'shield'
    | 'scale'
    | 'copyright'
}

export type LegalDocumentRef = {
  id: string
  title: string
  version: string
  effectiveDate: string
  summary: string
  category: FaqCategoryId
  route?: string
}

export const FAQ_META = {
  version: 'Version 2.0',
  effectiveDate: '15 décembre 2026',
  publisher: 'Horyzons',
  location: 'Lomé, Togo',
  director: 'Daven BANKA',
  email: 'privacy@theyann.com',
  site: 'theyann.com',
} as const

export const FAQ_CATEGORIES: FaqCategory[] = [
  {
    id: 'compte',
    title: 'Découvrir Yann & Compte',
    shortTitle: 'Compte',
    description: 'Inscription, âge requis, formats de contenus, sécurité et suppression du compte.',
    icon: 'compass',
  },
  {
    id: 'badge',
    title: 'Badge Yann & Paiements',
    shortTitle: 'Badge',
    description: 'Offres, Mobile Money, renouvellement, résiliation, rétractation et remboursements.',
    icon: 'badge-check',
  },
  {
    id: 'parrainage',
    title: 'Programme de parrainage',
    shortTitle: 'Parrainage',
    description: 'Code et lien d’invitation, validation des filleuls, avantages et bonnes pratiques.',
    icon: 'gift',
  },
  {
    id: 'confidentialite',
    title: 'Vie privée & Données',
    shortTitle: 'Vie privée',
    description: 'Données collectées, visibilité, durées de conservation, algorithme et vos droits.',
    icon: 'lock',
  },
  {
    id: 'cookies',
    title: 'Cookies & Traceurs',
    shortTitle: 'Cookies',
    description: 'Traceurs utilisés sur theyann.com et l’application mobile, consentement et réglages.',
    icon: 'cookie',
  },
  {
    id: 'securite',
    title: 'Sécurité & Mineurs',
    shortTitle: 'Sécurité',
    description: 'Protections 16–18 ans, tolérance zéro, outils de blocage et situations d’urgence.',
    icon: 'shield',
  },
  {
    id: 'communaute',
    title: 'Règles de la communauté',
    shortTitle: 'Communauté',
    description: 'Contenus interdits, modération, système d’avertissements et procédure d’appel.',
    icon: 'scale',
  },
  {
    id: 'propriete',
    title: 'Propriété intellectuelle',
    shortTitle: 'Droits & PI',
    description: 'Droits d’auteur, marques, droit à l’image, signalements et contestations de retrait.',
    icon: 'copyright',
  },
]

export const LEGAL_DOCUMENTS: LegalDocumentRef[] = [
  {
    id: 'cgu',
    title: 'Conditions générales d’utilisation',
    version: 'Version 2.0',
    effectiveDate: '15 décembre 2026',
    summary: 'Règles d’accès à Yann, création de compte, formats de contenus, modération et responsabilités.',
    category: 'compte',
    route: '/help/conditions',
  },
  {
    id: 'confidentialite',
    title: 'Politique de confidentialité',
    version: 'Version 2.0',
    effectiveDate: '15 décembre 2026',
    summary: 'Données collectées, finalités, fondements juridiques, durées de conservation et exercice de vos droits.',
    category: 'confidentialite',
    route: '/help/confidentialite',
  },
  {
    id: 'communaute',
    title: 'Règles de la communauté',
    version: 'Version 2.0',
    effectiveDate: '15 décembre 2026',
    summary: 'Principes de respect, contenus interdits, échelle progressive des sanctions et droit d’appel.',
    category: 'communaute',
    route: '/help/regles',
  },
  {
    id: 'badge',
    title: 'Conditions du badge',
    version: 'Version 2.0',
    effectiveDate: '15 décembre 2026',
    summary: 'Avantages du badge Yann, prix, paiements sécurisés, renouvellement, résiliation et remboursement.',
    category: 'badge',
  },
  {
    id: 'parrainage',
    title: 'Conditions du programme de parrainage',
    version: 'Version 2.0',
    effectiveDate: '15 décembre 2026',
    summary: 'Fonctionnement des codes d’invitation, validation des filleuls, avantages et lutte contre la fraude.',
    category: 'parrainage',
  },
  {
    id: 'mineurs',
    title: 'Protection des mineurs et sécurité',
    version: 'Version 2.0',
    effectiveDate: '15 décembre 2026',
    summary: 'Âge minimum de 16 ans, protections automatiques 16–18 ans, tolérance zéro et outils de sécurité.',
    category: 'securite',
  },
  {
    id: 'cookies',
    title: 'Politique relative aux cookies et traceurs',
    version: 'Version 2.0',
    effectiveDate: '15 décembre 2026',
    summary: 'Catégories de traceurs, absence de publicité ciblée, durée de conservation et gestion du consentement.',
    category: 'cookies',
    route: '/cookies',
  },
  {
    id: 'pi',
    title: 'Politique de propriété intellectuelle',
    version: 'Version 2.0',
    effectiveDate: '15 décembre 2026',
    summary: 'Protection des créateurs, respect des marques, droit à l’image, signalements et contestations.',
    category: 'propriete',
  },
  {
    id: 'mentions',
    title: 'Mentions légales',
    version: 'Version 2.0',
    effectiveDate: '15 décembre 2026',
    summary: 'Éditeur Horyzons (Lomé, Togo), direction de publication, protection des données et contacts.',
    category: 'compte',
  },
]

export const FAQ_ITEMS: FaqItem[] = [
  // ── 1. Découvrir Yann & Compte ──────────────────────────────────────────────
  {
    id: 'quest-ce-que-yann',
    category: 'compte',
    featured: true,
    question: 'Qu’est-ce que Yann et qui édite la plateforme ?',
    answer:
      'Yann est un réseau social conçu pour redéfinir la façon dont l’information est perçue et circule en Afrique et dans le monde. La plateforme (application mobile, version web et site theyann.com) est éditée et exploitée par Horyzons, basée à Lomé au Togo, sous la direction de publication de son fondateur Daven BANKA.',
    bullets: [
      'Les personnes inscrites sur Yann sont appelées les « Yannies » ou les membres.',
      'Yann permet de créer un profil public ou privé, publier, échanger et rejoindre des groupes et communautés.',
      'Les documents officiels sont disponibles en français ; en cas de traduction, la version française fait foi.',
    ],
    source: 'CGU · Art. 1, 2 & 43 · Mentions légales · Art. 1 & 2',
    docId: 'cgu',
    keywords: ['yann', 'horyzons', 'lome', 'togo', 'editeur', 'daven banka', 'yannies', 'mission'],
  },
  {
    id: 'formats-contenus',
    category: 'compte',
    question: 'Quels formats de contenus et d’espaces existent sur Yann ?',
    answer:
      'Yann rassemble plusieurs formats adaptés à chaque manière de s’exprimer, ainsi que des espaces de discussion privés ou thématiques.',
    bullets: [
      'Publication : contenu diffusé dans le fil sous forme de texte, photo, carrousel ou vidéo.',
      'Mémo : publication courte, principalement textuelle.',
      'Reel : vidéo courte présentée dans un lecteur immersif.',
      'Moment : contenu éphémère visible pendant une durée limitée (archivable en privé si vous le choisissez).',
      'Combiné : œuvre structurée en plusieurs parties ordonnées (publications, Mémos, médias) avec sommaire et progression de lecture.',
      'Groupes privés & Communautés : échanges entre membres invités ou espaces thématiques publics ou sur validation.',
    ],
    source: 'CGU · Art. 3 & 13',
    docId: 'cgu',
    keywords: ['publication', 'memo', 'reel', 'moment', 'combine', 'groupe', 'communaute', 'format'],
  },
  {
    id: 'yann-est-il-gratuit',
    category: 'compte',
    question: 'L’utilisation de Yann est-elle gratuite ?',
    answer:
      'Oui. L’inscription et l’utilisation des fonctionnalités de base de Yann sont entièrement gratuites. Seuls les frais de connexion Internet et de données mobiles facturés par votre opérateur restent à votre charge. Les services complémentaires payants, comme le badge Yann, ne sont jamais facturés sans votre accord exprès.',
    source: 'CGU · Art. 19',
    docId: 'cgu',
    keywords: ['gratuit', 'prix', 'cout', 'abonnement', 'inscription', 'donnees mobiles'],
  },
  {
    id: 'age-minimum',
    category: 'compte',
    featured: true,
    question: 'Quel est l’âge minimum requis pour créer un compte ?',
    answer:
      'Vous devez avoir au moins 16 ans pour créer un compte et utiliser Yann. Si la loi de votre pays fixe un âge supérieur pour utiliser un réseau social ou consentir seul au traitement de vos données personnelles, cet âge s’applique.',
    bullets: [
      'Aucun compte ne peut être créé pour une personne n’ayant pas l’âge requis, y compris par un parent.',
      'Votre date de naissance réelle est demandée à l’inscription et n’est jamais affichée publiquement.',
      'Les membres âgés de 16 à 18 ans bénéficient automatiquement de protections renforcées.',
    ],
    source: 'CGU · Art. 6 · Protection des mineurs · Art. 1 & 2',
    docId: 'cgu',
    keywords: ['age', '16 ans', 'mineur', 'date de naissance', 'inscription', 'enfant'],
  },
  {
    id: 'plusieurs-comptes-organisation',
    category: 'compte',
    question: 'Puis-je avoir plusieurs comptes ou créer un compte d’organisation ?',
    answer:
      'Chaque personne physique ne peut détenir qu’un seul compte personnel actif. Toutefois, les entreprises, médias, institutions, associations et personnalités peuvent disposer d’un compte d’organisation géré par une personne habilitée.',
    bullets: [
      'La création de comptes multiples pour contourner une sanction, manipuler les interactions ou tromper d’autres membres est interdite.',
      'L’organisation reste responsable de tous les contenus publiés et actions effectuées depuis son compte, y compris par ses employés ou prestataires.',
    ],
    source: 'CGU · Art. 10 & 12',
    docId: 'cgu',
    keywords: ['multi-compte', 'entreprise', 'organisation', 'media', 'association', 'deux comptes'],
  },
  {
    id: 'securite-nom-utilisateur',
    category: 'compte',
    question: 'Comment choisir mon nom d’utilisateur et protéger mon compte ?',
    answer:
      'Vous choisissez un nom d’utilisateur unique qui ne doit ni porter atteinte aux droits d’autrui (marques, personnalités), ni être trompeur ou injurieux. Vous pouvez aussi vous inscrire avec un compte Google sans que Yann n’ait jamais accès à votre mot de passe Google.',
    bullets: [
      'Utilisez un mot de passe robuste et unique, et déconnectez-vous des appareils partagés.',
      'Ne communiquez jamais vos identifiants ni vos codes de confirmation : l’équipe Yann ne vous les demandera jamais.',
      'Yann envoie des alertes de sécurité lors d’une connexion depuis un nouvel appareil et demande une confirmation pour les actions sensibles.',
    ],
    source: 'CGU · Art. 8, 9 & 11',
    docId: 'cgu',
    keywords: ['nom utilisateur', 'handle', 'mot de passe', 'google', 'securite', 'piratage', 'code'],
  },
  {
    id: 'supprimer-compte',
    category: 'compte',
    question: 'Comment désactiver ou supprimer définitivement mon compte ?',
    answer:
      'Vous pouvez supprimer votre compte à tout moment depuis les paramètres de l’application (rubrique gestion du compte), après confirmation de votre identité. Avant la suppression, vous pouvez télécharger une copie de vos données.',
    bullets: [
      'Votre compte reste désactivé et invisible pendant un délai de grâce de 30 jours, durant lequel vous pouvez annuler la suppression en vous reconnectant.',
      'Passé 30 jours, votre compte, votre profil et vos contenus sont supprimés définitivement.',
      'Les messages que vous avez envoyés peuvent subsister dans les conversations de vos correspondants.',
      'La suppression du compte met fin à un éventuel abonnement au badge sans remboursement de la période en cours, sauf disposition légale contraire.',
    ],
    source: 'CGU · Art. 31 · Conditions du badge · Art. 16',
    docId: 'cgu',
    keywords: ['supprimer', 'desactiver', 'compte', '30 jours', 'exporter', 'quitter'],
  },

  // ── 2. Badge Yann & Paiements ──────────────────────────────────────────────
  {
    id: 'quest-ce-que-le-badge',
    category: 'badge',
    featured: true,
    question: 'Qu’est-ce que le badge Yann et que ne garantit-il pas ?',
    answer:
      'Le badge Yann est un signe distinctif payant affiché à côté de votre nom sur votre profil, vos contenus, vos commentaires et dans les résultats de recherche, accompagné des avantages décrits sur l’écran de souscription (options de personnalisation ou accès à certaines fonctionnalités).',
    bullets: [
      'Il ne constitue pas une garantie d’identité, sauf si l’offre le précise expressément et qu’une vérification a été effectuée.',
      'Il ne représente ni une approbation de vos opinions par Horyzons, ni une certification d’exactitude de vos publications.',
      'Il ne garantit pas une visibilité particulière et ne dispense jamais du respect des CGU et des Règles de la communauté.',
    ],
    source: 'Conditions du badge · Art. 2 & 3',
    docId: 'badge',
    keywords: ['badge', 'certifie', 'avantages', 'statut', 'verification', 'visibilite'],
  },
  {
    id: 'eligibilite-paiement-badge',
    category: 'badge',
    question: 'Qui peut souscrire au badge et quels moyens de paiement sont acceptés ?',
    answer:
      'Tout membre disposant d’un compte Yann actif sans restriction, d’un profil complet conforme (nom et photo), de l’âge légal pour contracter (ou de l’accord de son représentant légal) et n’ayant pas subi de retrait de badge pour manquement grave au cours des 12 derniers mois peut souscrire.',
    bullets: [
      'Les prix sont affichés dans la monnaie de votre pays lorsque c’est possible (par exemple en francs CFA), toutes taxes comprises.',
      'Moyens acceptés selon votre pays : Mobile Money (opérateurs locaux disponibles) et carte bancaire via un prestataire sécurisé.',
      'Horyzons n’a jamais accès au code secret de votre compte Mobile Money ni au numéro complet de votre carte bancaire.',
      'Le badge est activé dès la confirmation du paiement, et un justificatif reste disponible dans l’application.',
    ],
    note: 'Si un paiement reste en attente, vérifiez son statut avant de tenter un second paiement. En cas de double débit, le montant prélevé en trop vous est remboursé.',
    source: 'Conditions du badge · Art. 4, 6, 9, 10, 11 & 12',
    docId: 'badge',
    keywords: ['mobile money', 'carte bancaire', 'fcfa', 'paiement', 'justificatif', 'double debit', 'souscrire'],
  },
  {
    id: 'renouvellement-echec-badge',
    category: 'badge',
    question: 'Comment fonctionne le renouvellement du badge et qu’arrive-t-il en cas d’échec ?',
    answer:
      'Lorsque votre moyen de paiement le permet et que vous l’avez accepté, le badge est renouvelé automatiquement pour une durée identique (mensuelle ou annuelle) au prix en vigueur. Pour les paiements ne permettant pas le renouvellement automatique (certains paiements Mobile Money), un rappel vous invite à renouveler manuellement.',
    bullets: [
      'Vous êtes informé à l’avance avant chaque renouvellement d’une offre annuelle.',
      'Toute hausse de prix applicable à un abonnement en cours vous est notifiée au moins 30 jours avant le renouvellement.',
      'En cas d’échec du paiement de renouvellement, vous bénéficiez d’une période de grâce de 7 jours pendant laquelle le badge reste actif et de nouvelles tentatives sont effectuées avant désactivation.',
    ],
    source: 'Conditions du badge · Art. 8, 13 & 14',
    docId: 'badge',
    keywords: ['renouvellement', 'automatique', 'echec', '7 jours', 'periode de grace', 'hausse prix'],
  },
  {
    id: 'resiliation-remboursement-badge',
    category: 'badge',
    question: 'Comment résilier le badge ou demander un remboursement ?',
    answer:
      'Vous pouvez résilier votre abonnement à tout moment depuis l’application, rubrique Badge et paiement, aussi simplement que vous y avez souscrit. La résiliation prend effet à la fin de la période en cours et aucun nouveau prélèvement n’est effectué.',
    bullets: [
      'Droit de rétractation : lorsque la loi applicable vous l’accorde, vous disposez de 14 jours à compter de la souscription pour l’exercer (un montant proportionnel à la période déjà écoulée peut rester dû).',
      'Cas de remboursement : double paiement ou montant erroné, souscription refusée après paiement, indisponibilité prolongée imputable à Horyzons, arrêt du badge ou refus d’une modification défavorable (au prorata de la période restante).',
      'Délai : les remboursements sont effectués sur le moyen de paiement d’origine sous 14 jours à compter de la décision.',
      'Service client badge : accusé de réception sous 48 heures et réponse sous 15 jours avec votre référence de justificatif.',
    ],
    source: 'Conditions du badge · Art. 15, 17, 18, 19 & 22',
    docId: 'badge',
    keywords: ['resilier', 'annuler', 'remboursement', 'retractation', '14 jours', '48 heures', 'reclamation'],
  },
  {
    id: 'suspension-retrait-badge',
    category: 'badge',
    question: 'Pourquoi mon badge peut-il être temporairement suspendu ou retiré ?',
    answer:
      'Horyzons peut suspendre temporairement le badge si vous modifiez votre nom affiché, le temps de vérifier la conformité du nouveau nom. Le badge peut être retiré sans remboursement en cas de manquement grave.',
    bullets: [
      'Motifs de retrait : violation grave ou répétée des règles, usurpation d’identité, présentation trompeuse du badge comme certification officielle, fraude ou contestation abusive d’un paiement valable.',
      'Vous êtes informé du motif et pouvez contester selon la procédure d’appel : si l’appel aboutit, le badge est rétabli et la durée de suspension est compensée.',
    ],
    source: 'Conditions du badge · Art. 20 & 21',
    docId: 'badge',
    keywords: ['retrait', 'suspension', 'changement de nom', 'appel', 'fraude', 'badge retire'],
  },

  // ── 3. Programme de parrainage ─────────────────────────────────────────────
  {
    id: 'fonctionnement-parrainage',
    category: 'parrainage',
    featured: true,
    question: 'Comment inviter des proches avec le programme de parrainage ?',
    answer:
      'La participation au programme de parrainage est gratuite et facultative pour tout membre ayant un compte actif et en règle. Vous retrouvez votre code et votre lien personnels dans l’application, rubrique Parrainage.',
    bullets: [
      'Votre proche (le « Filleul ») doit saisir votre code lors de son inscription ou s’inscrire directement via votre lien de parrainage.',
      'Le rattachement ne peut être ni ajouté ni modifié après la création du compte.',
      'Un Filleul ne peut avoir qu’un seul Parrain.',
    ],
    source: 'Conditions du programme de parrainage · Art. 1 à 4',
    docId: 'parrainage',
    keywords: ['parrainage', 'code', 'lien', 'inviter', 'filleul', 'parrain'],
  },
  {
    id: 'validation-parrainage',
    category: 'parrainage',
    question: 'Quand un parrainage est-il validé et quels avantages puis-je obtenir ?',
    answer:
      'Un parrainage est validé lorsque le Filleul remplit l’ensemble des critères affichés dans l’application. Vous pouvez suivre le statut de chaque parrainage en temps réel (en attente, validé ou refusé).',
    bullets: [
      'Critères de validation : nouveau compte (jamais inscrit auparavant), âge requis, e-mail ou téléphone confirmé, profil complété, utilisation réelle pendant la période indiquée et compte non suspendu ni supprimé.',
      'Avantages : remises sur des services payants (comme le badge) ou accès à des fonctionnalités, personnels, non cessibles et non échangeables contre de l’argent sauf mention contraire.',
      'Délai : sauf mention contraire, l’avantage est attribué dans les 30 jours suivant la validation et expire passé sa date limite.',
      'Confidentialité : le Parrain voit uniquement le nom d’utilisateur de ses Filleuls et le statut du parrainage.',
    ],
    source: 'Conditions du programme de parrainage · Art. 5, 6 & 12',
    docId: 'parrainage',
    keywords: ['valide', 'validation', 'remise', 'avantage', '30 jours', 'statut', 'recompense'],
  },
  {
    id: 'regles-fraude-parrainage',
    category: 'parrainage',
    question: 'Quelles pratiques sont interdites dans le cadre du parrainage ?',
    answer:
      'Le partage de votre code doit rester loyal et respectueux. Horyzons vérifie les inscriptions (notamment via les données techniques comme les appareils et adresses IP) afin de prévenir les abus.',
    bullets: [
      'Interdits : spam ou messages non sollicités en masse, publication du code dans des commentaires ou espaces qui l’interdisent, promesses trompeuses de gains financiers, achat de publicité utilisant les marques Yann ou Horyzons.',
      'Fraudes sanctionnées : auto-parrainage, faux comptes ou comptes multiples, robots/scripts, vente de codes ou rémunération de filleuls.',
      'Sanctions : refus ou annulation des parrainages et avantages, exclusion du Programme, voire suppression du compte (avec droit d’appel).',
    ],
    source: 'Conditions du programme de parrainage · Art. 7 à 10',
    docId: 'parrainage',
    keywords: ['fraude', 'interdit', 'spam', 'auto-parrainage', 'sanction', 'faux comptes'],
  },

  // ── 4. Vie privée & Données personnelles ───────────────────────────────────
  {
    id: 'engagements-donnees',
    category: 'confidentialite',
    featured: true,
    question: 'Yann vend-il mes données personnelles ou lit-il mes messages privés pour les recommandations ?',
    answer:
      'Non. Horyzons ne vend pas vos données personnelles et ne vend pas vos contenus. De plus, nous n’utilisons jamais le contenu de vos messages privés pour personnaliser les contenus qui vous sont recommandés.',
    bullets: [
      'Nous collectons uniquement les données utiles aux finalités décrites dans la Politique de confidentialité.',
      'Nous ne demandons pas volontairement de données sensibles (origine, opinions politiques, religion, santé, orientation sexuelle) et ne vous ciblons jamais sur ces critères.',
      'Les coordonnées GPS précises intégrées aux métadonnées de vos photos sont automatiquement retirées avant publication, sauf si vous ajoutez vous-même un lieu.',
      'Les échanges avec nos serveurs sont chiffrés et vos mots de passe sont stockés sous forme chiffrée irréversible.',
    ],
    source: 'Politique de confidentialité · Art. 3, 6, 7, 16 & 35',
    docId: 'confidentialite',
    keywords: ['vente', 'donnees', 'messages prives', 'exif', 'gps', 'chiffrement', 'vie privee'],
  },
  {
    id: 'visibilite-profil-contenus',
    category: 'confidentialite',
    question: 'Qui peut voir mon profil, mes publications et mes messages ?',
    answer:
      'Vous maîtrisez la visibilité de votre compte et de vos interactions depuis vos paramètres de confidentialité.',
    bullets: [
      'Toujours publics (même en compte privé) : votre nom affiché, votre nom d’utilisateur, votre photo de profil et la présence éventuelle d’un badge.',
      'Compte public : votre profil et vos contenus sont visibles par tous, y compris hors de Yann et sur les moteurs de recherche.',
      'Compte privé : vos contenus ne sont visibles que par les abonnés que vous avez acceptés.',
      'Messages privés : visibles uniquement par les participants à la conversation.',
      'Contrôles granulaires : vous choisissez qui peut vous écrire, vous mentionner, commenter, vous ajouter à un groupe, republier ou télécharger vos Reels, et vous pouvez masquer votre statut d’activité.',
    ],
    source: 'Politique de confidentialité · Art. 5, 27 & 38',
    docId: 'confidentialite',
    keywords: ['compte prive', 'public', 'visibilite', 'parametres', 'statut activite', 'telechargement reel'],
  },
  {
    id: 'durees-conservation',
    category: 'confidentialite',
    question: 'Combien de temps Yann conserve-t-il mes données ?',
    answer:
      'Vos données ne sont conservées que le temps nécessaire aux finalités pour lesquelles elles sont traitées, puis supprimées ou rendues anonymes.',
    table: {
      headers: ['Catégorie de données', 'Durée de conservation'],
      rows: [
        ['Compte et profil', 'Durée du compte, puis suppression 30 jours après votre demande'],
        ['Contenus publiés & brouillons', 'Jusqu’à leur suppression par vous ou la suppression du compte'],
        ['Historique de recherche', 'Jusqu’à effacement manuel, et au plus 12 mois'],
        ['Journaux techniques et de connexion', '12 mois maximum'],
        ['Échanges avec le centre d’aide', '3 ans après le dernier échange'],
        ['Données de modération et sanctions', 'Durée de l’affaire et des recours ; jusqu’à 5 ans pour manquements graves'],
        ['Données de paiement et justificatifs', 'Durée imposée par la réglementation comptable et fiscale'],
        ['Sauvegardes techniques', 'Jusqu’à 90 jours après suppression des données d’origine'],
      ],
    },
    source: 'Politique de confidentialité · Art. 34',
    docId: 'confidentialite',
    keywords: ['conservation', 'duree', 'retention', 'sauvegarde', 'historique', 'suppression'],
  },
  {
    id: 'exercer-droits-donnees',
    category: 'confidentialite',
    question: 'Quels sont mes droits sur mes données et comment les exercer ?',
    answer:
      'Vous disposez d’un droit d’accès, de rectification, d’effacement, d’opposition, de limitation, de portabilité, de retrait du consentement et, lorsque la loi le prévoit, de directives après décès.',
    bullets: [
      'Directement dans l’application : modification du profil, téléchargement d’une copie complète de vos données (profil, contenus, messages, paiements), gestion des autorisations et suppression du compte.',
      'Par écrit : depuis le centre d’aide ou auprès du responsable de la protection des données à privacy@theyann.com (y compris si vous n’êtes pas membre de Yann).',
      'Délai de réponse : 1 mois à compter de la réception de votre demande (prolongeable de 2 mois pour les demandes complexes). L’exercice de vos droits est gratuit.',
      'En cas de difficulté persistante, vous pouvez saisir l’autorité de protection des données personnelles de votre pays.',
    ],
    source: 'Politique de confidentialité · Art. 36, 37, 39 & 42',
    docId: 'confidentialite',
    keywords: ['droits', 'rgpd', 'portabilite', 'copie', 'telecharger donnees', 'dpo', 'privacy'],
  },
  {
    id: 'recommandations-algorithme',
    category: 'confidentialite',
    question: 'Comment fonctionne le fil personnalisé et comment influencer les recommandations ?',
    answer:
      'Yann organise votre fil, Explorer et le lecteur de Reels à partir de signaux comme les comptes que vous suivez, vos interactions (j’aime, durée de visionnage, favoris), la popularité et la date des contenus, votre langue et votre localisation approximative.',
    bullets: [
      'La fonction « Pourquoi ce contenu » vous explique les principales raisons d’une recommandation.',
      'Vous pouvez ajuster vos recommandations à tout moment en masquant un contenu, en choisissant « Pas intéressé », en cessant de suivre un compte ou en effaçant votre historique de recherche.',
    ],
    source: 'CGU · Art. 17 · Politique de confidentialité · Art. 18',
    docId: 'confidentialite',
    keywords: ['algorithme', 'recommandation', 'fil', 'explorer', 'pourquoi ce contenu', 'pas interesse'],
  },

  // ── 5. Cookies & Traceurs ──────────────────────────────────────────────────
  {
    id: 'cookies-utilises',
    category: 'cookies',
    question: 'Quels cookies et traceurs Yann utilise-t-il ?',
    answer:
      'Yann distingue les traceurs strictement nécessaires (connexion, sécurité anti-robots, disponibilité, paiement, mémorisation de vos choix) des traceurs optionnels (préférences d’affichage, mesure d’audience, fonctionnalités tierces comme la connexion Google).',
    bullets: [
      'À la date d’entrée en vigueur de la Version 2.0, Yann n’utilise aucun traceur publicitaire et ne permet à aucune régie publicitaire tierce de suivre votre navigation sur theyann.com.',
      'Tant que vous n’avez pas fait de choix dans le bandeau, seuls les traceurs strictement nécessaires sont déposés.',
      'Fermer le bandeau sans choisir équivaut à un refus, sans bloquer votre accès au site.',
    ],
    source: 'Politique cookies et traceurs · Art. 5 à 10 & 14',
    docId: 'cookies',
    keywords: ['cookies', 'traceurs', 'publicite', 'bandeau', 'consentement', 'refus'],
  },
  {
    id: 'duree-gestion-cookies',
    category: 'cookies',
    question: 'Combien de temps mon choix cookies est-il conservé et comment le modifier ?',
    answer:
      'Aucun traceur soumis à votre consentement n’est conservé plus de 13 mois, et votre choix de consentement est conservé 6 mois maximum avant de vous être redemandé.',
    bullets: [
      'Sur le site web : cliquez à tout moment sur « Gérer les cookies » en bas de page ou consultez la page Politique de cookies (/cookies) pour ajuster ou retirer votre accord.',
      'Sur l’application mobile : Yann utilise des identifiants techniques de session et de notification, et n’accède pas à l’identifiant publicitaire de votre téléphone à des fins publicitaires.',
      'Dans les e-mails : vous pouvez désactiver le chargement automatique des images dans votre messagerie pour bloquer le pixel d’ouverture.',
    ],
    source: 'Politique cookies et traceurs · Art. 4, 11, 12, 15 & 17',
    docId: 'cookies',
    keywords: ['13 mois', '6 mois', 'gerer les cookies', 'mobile', 'identifiant publicitaire', 'pixel'],
  },

  // ── 6. Sécurité & Protection des mineurs ───────────────────────────────────
  {
    id: 'protections-mineurs-16-18',
    category: 'securite',
    featured: true,
    question: 'Quelles protections automatiques s’appliquent aux membres de 16 à 18 ans ?',
    answer:
      'La sécurité des plus jeunes est prioritaire sur Yann. Les comptes des membres âgés de 16 à 18 ans bénéficient par défaut d’un ensemble complet de protections renforcées et d’outils de bien-être.',
    bullets: [
      'Compte privé par défaut : seules les personnes acceptées voient les contenus.',
      'Les adultes inconnus (non mutuellement abonnés) ne peuvent pas envoyer de message privé, et le compte n’est pas suggéré aux adultes sans lien — ces deux protections s’appliquent jusqu’à 18 ans.',
      'Seules les personnes suivies peuvent mentionner le membre, l’ajouter comme collaborateur ou l’intégrer à un groupe.',
      'Filtrage automatique des commentaires injurieux, localisation masquée par défaut et exclusion des contenus sensibles, alcool ou jeux d’argent des recommandations.',
      'Outils de bien-être : rappels de pause, mode silencieux la nuit, masquage du nombre de j’aime et limitation des notifications.',
    ],
    source: 'Protection des mineurs et sécurité · Art. 5 & 6',
    docId: 'mineurs',
    keywords: ['mineurs', '16 ans', '18 ans', 'adolescent', 'protection', 'bien-etre', 'mode silencieux'],
  },
  {
    id: 'parents-signalement-enfant',
    category: 'securite',
    question: 'Comment un parent peut-il signaler le compte d’un enfant n’ayant pas l’âge requis ?',
    answer:
      'Les parents et représentants légaux peuvent nous contacter à tout moment depuis le centre d’aide (sans avoir besoin de compte Yann) ou en écrivant à privacy@theyann.com. Leurs demandes sont traitées en priorité.',
    bullets: [
      'Si un compte appartient à une personne n’ayant pas l’âge requis, il est désactivé avec un délai pour prouver l’âge, puis supprimé avec ses données à défaut de preuve.',
      'Les justificatifs éventuellement fournis lors d’une vérification d’âge sont utilisés uniquement pour cette vérification puis supprimés.',
    ],
    source: 'Protection des mineurs et sécurité · Art. 3, 4 & 15',
    docId: 'mineurs',
    keywords: ['parent', 'representant legal', 'enfant', 'verification age', 'supprimer compte mineur'],
  },
  {
    id: 'outils-securite-bloquer-restreindre',
    category: 'securite',
    question: 'Quelle est la différence entre bloquer, restreindre et masquer un compte ?',
    answer:
      'Chaque membre dispose d’outils discrets pour contrôler ses interactions, sans que la personne concernée en soit informée.',
    bullets: [
      'Bloquer : le compte bloqué ne peut plus voir votre profil ni vos contenus, ne vous trouve plus dans la recherche et ne peut plus vous écrire.',
      'Restreindre : ses commentaires sur vos contenus ne sont visibles que par lui, et ses messages arrivent dans une boîte séparée.',
      'Masquer : le compte ou le contenu n’apparaît plus dans votre fil.',
      'Vous pouvez également désactiver les commentaires sur une publication, filtrer certains mots et quitter un groupe à tout moment.',
    ],
    source: 'Protection des mineurs et sécurité · Art. 9 & 10',
    docId: 'mineurs',
    keywords: ['bloquer', 'restreindre', 'masquer', 'filtrer mots', 'harcelement', 'interactions'],
  },
  {
    id: 'urgence-tolerance-zero',
    category: 'securite',
    question: 'Que fait Yann en cas de danger immédiat, de détresse ou d’exploitation de mineurs ?',
    answer:
      'Si vous pensez qu’une personne est en danger immédiat, contactez d’abord les services d’urgence de votre pays, puis signalez le contenu sur Yann. Lorsque nous estimons de bonne foi qu’une vie est menacée, nous pouvons transmettre les informations nécessaires aux secours.',
    bullets: [
      'Tolérance zéro contre l’exploitation ou l’abus sexuel de mineurs (y compris contenu fictif ou généré par IA) : retrait immédiat, suppression définitive du compte sans procédure d’appel ordinaire et signalement aux autorités compétentes.',
      'En cas de contenu ou de recherche évoquant une détresse ou une automutilation, Yann peut proposer des ressources d’aide et des numéros d’écoute.',
    ],
    source: 'Protection des mineurs et sécurité · Art. 7, 8, 13 & 14',
    docId: 'mineurs',
    keywords: ['urgence', 'danger', 'suicide', 'detresse', 'tolerance zero', 'exploitation', 'autorites'],
  },

  // ── 7. Règles de la communauté & Modération ────────────────────────────────
  {
    id: 'contenus-interdits-communaute',
    category: 'communaute',
    question: 'Quels contenus et comportements sont interdits sur Yann ?',
    answer:
      'Yann protège la liberté d’expression et de débat tout en garantissant la sécurité de chacun. Les règles s’appliquent à tous les espaces (profils, publications, Mémos, Reels, Moments, Combinés, commentaires, messages privés, groupes et communautés).',
    bullets: [
      'Sécurité : violence, menaces (même sous forme de blague), soutien aux organisations dangereuses, incitation au suicide ou aux activités dangereuses.',
      'Respect : discours de haine, harcèlement, intimidation, exploitation sexuelle et partage d’images intimes sans consentement (y compris montages IA).',
      'Intégrité : usurpation d’identité (les comptes parodiques ou de fans doivent l’indiquer clairement), faux comptes, spam/achat d’interactions, arnaques et fausses informations nuisibles.',
      'IA réaliste : tout contenu réaliste créé ou fortement modifié par IA représentant des personnes ou événements réels doit être signalé clairement ; il est interdit de l’utiliser pour tromper ou nuire.',
      'Contenus sensibles : nudité explicite interdite ; les images choquantes d’information ou de dénonciation doivent être marquées comme sensibles.',
    ],
    note: 'Le contexte et l’intérêt public (actualité, éducation, art, satire, débat) sont pris en compte lors de l’examen, sauf pour l’exploitation de mineurs, la promotion du terrorisme et les menaces réelles.',
    source: 'Règles de la communauté · Art. 1 à 25',
    docId: 'communaute',
    keywords: ['interdit', 'regles', 'haine', 'harcelement', 'ia', 'deepfake', 'arnaque', 'spam', 'parodie'],
  },
  {
    id: 'systeme-avertissements-sanctions',
    category: 'communaute',
    featured: true,
    question: 'Comment fonctionne le système d’avertissements et de sanctions progressives ?',
    answer:
      'Les infractions sont comptabilisées sur votre compte pendant 12 mois. Sauf infraction grave entraînant une suppression immédiate, les mesures suivent une échelle progressive et les décisions importantes font l’objet d’un examen humain.',
    table: {
      headers: ['Infractions cumulées sur 12 mois', 'Mesure habituelle'],
      rows: [
        ['1re infraction', 'Retrait du contenu et avertissement'],
        ['2e infraction', 'Restriction de certaines fonctions pendant 24 heures'],
        ['3e infraction', 'Restriction de certaines fonctions pendant 7 jours'],
        ['4e infraction', 'Suspension du compte pendant 30 jours'],
        ['5e infraction', 'Suppression définitive du compte'],
      ],
    },
    note: 'Une infraction grave (exploitation de mineurs, terrorisme, menaces crédibles, diffusion d’images intimes non consenties, chantage sexuel, arnaques organisées, contournement de sanction) peut entraîner directement la suppression définitive.',
    source: 'Règles de la communauté · Art. 26, 28 & 29 · CGU · Art. 25',
    docId: 'communaute',
    keywords: ['sanction', 'avertissement', 'suspension', 'bannissement', 'infraction', '12 mois', 'moderation'],
  },
  {
    id: 'signaler-et-faire-appel',
    category: 'communaute',
    question: 'Comment signaler un contenu ou contester une décision de modération ?',
    answer:
      'Tout membre peut signaler un contenu, commentaire, message, profil, groupe ou communauté depuis son menu (« Signaler »). Les signalements sont strictement confidentiels : la personne signalée n’est pas informée de votre identité.',
    bullets: [
      'Vous disposez de 30 jours à compter de la notification pour faire appel d’une décision (depuis la notification, l’état du compte dans les paramètres ou le centre d’aide si vous n’avez plus accès au compte).',
      'Votre appel est examiné par une personne différente de celle ayant pris la décision initiale, dans un délai indicatif de 7 jours.',
      'Si l’appel est fondé, le contenu est rétabli, la sanction est levée et l’avertissement est retiré.',
      'Les signalements abusifs répétés et de mauvaise foi constituent eux-mêmes une infraction sanctionnable.',
    ],
    source: 'Règles de la communauté · Art. 27, 30, 31 & 32',
    docId: 'communaute',
    keywords: ['signaler', 'appel', 'contester', 'erreur', '30 jours', '7 jours', 'confidentiel'],
  },

  // ── 8. Propriété intellectuelle ────────────────────────────────────────────
  {
    id: 'propriete-de-mes-contenus',
    category: 'propriete',
    question: 'Mes publications et créations m’appartiennent-elles toujours sur Yann ?',
    answer:
      'Oui. Vous conservez l’intégralité des droits de propriété intellectuelle sur les contenus que vous publiez sur Yann. Horyzons ne revendique aucune propriété sur vos œuvres et ne les vend jamais.',
    bullets: [
      'Vous accordez uniquement à Horyzons une licence non exclusive, gratuite et mondiale, strictement limitée à l’hébergement, l’adaptation technique (compression, miniature), l’affichage et la diffusion dans le respect de vos paramètres de confidentialité.',
      'Cette licence prend fin lorsque vous supprimez le contenu ou votre compte (sous réserve des sauvegardes techniques temporaires et des partages existants).',
      'Si Horyzons souhaite mettre en avant un de vos contenus hors de Yann (par exemple dans une campagne), votre accord préalable est demandé.',
    ],
    source: 'CGU · Art. 20 & 21',
    docId: 'cgu',
    keywords: ['droits auteur', 'propriete', 'licence', 'createur', 'mes contenus'],
  },
  {
    id: 'utiliser-musique-image-marque',
    category: 'propriete',
    question: 'Puis-je utiliser une musique, une photo, une marque ou l’image d’une personne ?',
    answer:
      'Vous ne pouvez publier que des contenus que vous avez créés ou pour lesquels vous disposez de toutes les autorisations nécessaires (auteurs, ayants droit musicaux, personnes reconnaissables dans un cadre privé).',
    bullets: [
      'Citer l’auteur, indiquer « droits réservés » ou ne pas monétiser ne suffit pas à rendre licite la reprise d’une œuvre protégée.',
      'Les courtes citations à des fins de critique, d’information, d’enseignement ou de parodie sont appréciées au cas par cas, sans jamais permettre de reproduire une œuvre entière.',
      'Vous pouvez mentionner une marque pour la commenter ou la comparer, sans créer de confusion ni vous faire passer pour son compte officiel.',
      'Les fonctions internes de partage, republication et intégration dans un Combiné ne transfèrent aucun droit ; le téléchargement d’un Reel autorisé reste réservé à un usage personnel et privé.',
    ],
    source: 'Politique de propriété intellectuelle · Art. 2, 4 à 10',
    docId: 'pi',
    keywords: ['musique', 'photo', 'marque', 'droit image', 'citation', 'reel', 'copyright'],
  },
  {
    id: 'signaler-contester-pi',
    category: 'propriete',
    question: 'Comment signaler une atteinte au droit d’auteur ou contester un retrait ?',
    answer:
      'Le titulaire des droits (ou son représentant habilité) peut signaler un contenu litigieux depuis le menu (« Signaler » › « Propriété intellectuelle »), via le formulaire du centre d’aide accessible sans compte, ou par e-mail à privacy@theyann.com.',
    bullets: [
      'Un signalement doit inclure : vos coordonnées, la description de l’œuvre/marque et justificatifs de droits, les liens précis sur Yann, le motif, une déclaration de bonne foi, la preuve de mandat si applicable et votre signature.',
      'En cas de retrait par erreur ou si vous disposez d’une autorisation, vous avez 30 jours pour contester depuis la notification ou le centre d’aide.',
      'La contestation est transmise au titulaire des droits ; sans action en justice ou maintien argumenté dans un délai de 10 jours ouvrés, Yann peut rétablir le contenu.',
      'Les atteintes répétées peuvent entraîner la suppression définitive du compte ; les signalements abusifs destinés à faire taire une critique sont sanctionnés.',
    ],
    source: 'Politique de propriété intellectuelle · Art. 11 à 16',
    docId: 'pi',
    keywords: ['dmca', 'contrefacon', 'piratage', 'retrait', 'contestation', '10 jours ouvres', 'titulaire'],
  },
]
