import React from 'react';
import { Link } from 'react-router-dom';
import SEO from '../components/SEO';
import PublicNav from '../components/PublicNav';
import PublicLegalStrip from '../components/PublicLegalStrip';
import './SolutionPages.css';

const Terms = () => {
  return (
    <div className="info-page-pro">
      <SEO
        title="Conditions générales d'utilisation | Brainet"
        description="Conditions générales d'utilisation des services Brainet : compte, contenus, responsabilités et droits des utilisateurs."
        url="https://www.lebrainet.com/terms"
      />
      <PublicNav />

      <header className="legal-doc-hero">
        <div className="legal-doc-container">
          <p className="legal-doc-kicker">Document juridique</p>
          <h1>Conditions générales d&apos;utilisation</h1>
          <p className="legal-doc-lead">
            Dernière mise à jour : 15 avril 2026. En accédant à Brainet, vous acceptez les présentes conditions dans leur
            version alors en ligne.
          </p>
        </div>
      </header>

      <main className="legal-doc-main">
        <article className="legal-prose">
          <h2>1. Objet</h2>
          <p>
            Les présentes Conditions générales d&apos;utilisation (« CGU ») régissent l&apos;accès et l&apos;usage des
            services numériques proposés sous la marque Brainet (le « Service »), incluant notamment le réseau social,
            la messagerie, les profils publics et les fonctionnalités associées accessibles depuis le site ou
            l&apos;application.
          </p>
          <p>
            Brainet est édité par la société ou l&apos;entité responsable du site (le « Éditeur »). L&apos;Éditeur se
            réserve le droit de faire évoluer le Service ; les CGU applicables sont celles publiées au moment de votre
            utilisation.
          </p>

          <h2>2. Définitions</h2>
          <p>
            <strong>Compte :</strong> espace personnel permettant d&apos;accéder au Service après authentification.
          </p>
          <p>
            <strong>Contenu :</strong> textes, images, vidéos, liens, messages et toute information publiée ou transmise
            par un Utilisateur sur le Service.
          </p>
          <p>
            <strong>Utilisateur :</strong> toute personne disposant d&apos;un Compte ou naviguant sur les parties
            accessibles du Service.
          </p>

          <h2>3. Acceptation des CGU</h2>
          <p>
            La création d&apos;un Compte ou l&apos;utilisation continue du Service vaut acceptation pleine et entière
            des présentes CGU et de la{' '}
            <Link to="/privacy">Politique de confidentialité</Link>. Si vous n&apos;acceptez pas ces documents, vous devez
            cesser d&apos;utiliser le Service et supprimer votre Compte lorsque la fonctionnalité est proposée.
          </p>

          <h2>4. Compte, sécurité et âge</h2>
          <p>
            Vous vous engagez à fournir des informations exactes, à maintenir la confidentialité de vos identifiants et
            à notifier sans délai toute utilisation non autorisée de votre Compte. Vous êtes responsable de l&apos;activité
            réalisée depuis votre Compte tant que vous n&apos;avez pas signalé une compromission.
          </p>
          <p>
            Le Service peut être réservé aux personnes ayant atteint l&apos;âge légal requis dans votre pays ou, le cas
            échéant, à un usage scolaire ou professionnel encadré par une organisation ; toute restriction affichée sur
            le Service prévaut.
          </p>

          <h2>5. Règles d&apos;usage et conduite</h2>
          <p>Il est notamment interdit d&apos;utiliser le Service pour :</p>
          <ul>
            <li>porter atteinte aux droits de tiers, à la dignité des personnes ou à l&apos;ordre public ;</li>
            <li>harceler, menacer, usurper l&apos;identité d&apos;autrui ou diffuser des contenus illicites ;</li>
            <li>introduire des virus, scripts ou dispositifs visant à perturber la sécurité ou la disponibilité du Service ;</li>
            <li>extraire massivement des données ou contourner des mesures techniques sans autorisation.</li>
          </ul>
          <p>
            L&apos;Éditeur peut modérer, retirer tout Contenu et suspendre ou clôturer un Compte en cas de manquement
            grave ou répété aux présentes CGU, sans préjudice des recours éventuels.
          </p>

          <h2>6. Contenus publiés par les Utilisateurs</h2>
          <p>
            Vous conservez vos droits sur les Contenus que vous publiez. Vous accordez toutefois à l&apos;Éditeur une
            licence non exclusive, mondiale et gratuite, pour la durée légale de protection, afin d&apos;héberger,
            reproduire, représenter, adapter et diffuser ces Contenus sur le Service et par les canaux nécessaires à son
            fonctionnement (y compris promotion raisonnable du Service).
          </p>
          <p>
            Vous garantissez disposer des autorisations nécessaires sur les Contenus publiés et indemnisez l&apos;Éditeur
            en cas de réclamation fondée résultant de leur mise en ligne.
          </p>

          <h2>7. Propriété intellectuelle du Service</h2>
          <p>
            La marque Brainet, l&apos;interface, les logiciels, bases de données et éléments graphiques du Service sont
            protégés. Toute reproduction, représentation ou exploitation non autorisée est interdite, sous réserve des
            exceptions légales.
          </p>

          <h2>8. Disponibilité et évolution</h2>
          <p>
            Le Service est fourni « en l&apos;état ». L&apos;Éditeur s&apos;efforce d&apos;en assurer la disponibilité
            mais ne garantit pas l&apos;absence d&apos;interruptions, d&apos;erreurs ou de maintenance. Des fonctionnalités
            peuvent être ajoutées, modifiées ou retirées ; les CGU et la politique de confidentialité seront adaptées en
            conséquence lorsque nécessaire.
          </p>

          <h2>9. Responsabilité</h2>
          <p>
            Dans les limites prévues par la loi applicable, l&apos;Éditeur ne saurait être tenu responsable des dommages
            indirects ou immatériels, ni des litiges entre Utilisateurs. La responsabilité de l&apos;Éditeur, toutes causes
            confondues, est limitée aux préjudices directs prouvés, dans une limite raisonnable compte tenu de la nature
            d&apos;un service numérique grand public.
          </p>

          <h2>10. Données personnelles</h2>
          <p>
            Le traitement des données à caractère personnel est décrit dans la{' '}
            <Link to="/privacy">Politique de confidentialité</Link>, qui fait partie intégrante de la relation contractuelle
            avec les Utilisateurs.
          </p>

          <h2>11. Liens et services tiers</h2>
          <p>
            Le Service peut contenir des liens vers des sites tiers. L&apos;Éditeur ne contrôle pas ces sites et décline
            toute responsabilité quant à leur contenu ou leurs pratiques.
          </p>

          <h2>12. Modification des CGU</h2>
          <p>
            Les CGU peuvent être mises à jour. La date de dernière mise à jour figure en tête de document. L&apos;usage
            du Service après publication des modifications vaut acceptation, sauf disposition impérative contraire.
          </p>

          <h2>13. Droit applicable et litiges</h2>
          <p>
            Sauf disposition impérative contraire, les présentes CGU sont régies par le droit applicable dans le pays
            d&apos;établissement de l&apos;Éditeur. En cas de différend, les parties rechercheront une solution amiable
            avant toute action judiciaire.
          </p>

          <footer className="legal-prose-footer">
            <p>
              Pour toute question relative aux présentes CGU :{' '}
              <a href="mailto:contact@lebrainet.com">contact@lebrainet.com</a>
            </p>
          </footer>
        </article>
      </main>

      <PublicLegalStrip />
    </div>
  );
};

export default Terms;
