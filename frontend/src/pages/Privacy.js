import React from 'react';
import SEO from '../components/SEO';
import PublicNav from '../components/PublicNav';
import PublicLegalStrip from '../components/PublicLegalStrip';
import './SolutionPages.css';

const Privacy = () => {
  return (
    <div className="info-page-pro">
      <SEO
        title="Politique de confidentialité | Brainet"
        description="Politique de confidentialité Brainet : données collectées, finalités, droits RGPD, sécurité et exercice de vos droits."
        url="https://www.lebrainet.com/privacy"
      />
      <PublicNav />

      <header className="legal-doc-hero">
        <div className="legal-doc-container">
          <p className="legal-doc-kicker">Protection des données</p>
          <h1>Politique de confidentialité</h1>
          <p className="legal-doc-lead">
            Dernière mise à jour : 15 avril 2026. Cette politique décrit comment Brainet traite les données à caractère
            personnel dans le cadre du Service.
          </p>
        </div>
      </header>

      <main className="legal-doc-main">
        <article className="legal-prose">
          <h2>1. Responsable du traitement</h2>
          <p>
            Le responsable du traitement des données collectées via le Service est l&apos;Éditeur de la plateforme
            Brainet, identifiable comme tel sur le site (mentions légales). Pour les questions relatives à la présente
            politique, vous pouvez écrire à :{' '}
            <a href="mailto:contact@lebrainet.com">contact@lebrainet.com</a>.
          </p>

          <h2>2. Données collectées</h2>
          <p>Selon votre usage du Service, peuvent être collectées notamment :</p>
          <ul>
            <li>
              <strong>Données d&apos;inscription et de compte :</strong> identifiant, nom, prénom, adresse électronique,
              photo de profil, éventuellement numéro de téléphone ou informations complémentaires que vous choisissez de
              renseigner ;
            </li>
            <li>
              <strong>Données d&apos;usage :</strong> publications, messages, interactions (likes, commentaires,
              abonnements), préférences d&apos;affichage lorsque vous les activez ;
            </li>
            <li>
              <strong>Données techniques :</strong> adresse IP, type d&apos;appareil et de navigateur, journaux de
              sécurité et d&apos;incident, identifiants de session, dans la mesure nécessaire au fonctionnement et à la
              sécurité du Service ;
            </li>
            <li>
              <strong>Données communiquées volontairement :</strong> contenu des messages adressés au support ou
              réponses à des enquêtes d&apos;amélioration du produit.
            </li>
          </ul>

          <h2>3. Finalités et bases légales</h2>
          <p>Les données sont traitées pour :</p>
          <ul>
            <li>
              <strong>Exécution du contrat</strong> (fourniture du compte, du fil d&apos;actualité, de la messagerie et
              des fonctionnalités associées) ;
            </li>
            <li>
              <strong>Intérêt légitime</strong> : sécurité du Service, lutte contre la fraude et les abus, amélioration
              des performances, statistiques agrégées et non nominatives lorsque possible ;
            </li>
            <li>
              <strong>Obligations légales</strong> lorsque la loi l&apos;impose (conservation de certaines traces,
              réponse aux autorités compétentes) ;
            </li>
            <li>
              <strong>Consentement</strong> lorsque requis (par exemple pour certaines communications ou cookies non
              essentiels), retirable à tout moment sans affecter la licéité du traitement antérieur.
            </li>
          </ul>

          <h2>4. Destinataires des données</h2>
          <p>
            Les données sont accessibles aux équipes habilitées de l&apos;Éditeur et à ses sous-traitants techniques
            strictement nécessaires à l&apos;hébergement, à la maintenance et à la sécurité (hébergeur, prestataire
            d&apos;authentification, outils d&apos;analyse d&apos;audience le cas échéant), dans le respect de contrats
            encadrant la confidentialité et la conformité au RGPD.
          </p>
          <p>
            Les Contenus que vous rendez publics sur le Service (profil, publications) sont visibles selon les paramètres
            et le fonctionnement du réseau ; ils ne sont pas « vendus » à des annonceurs au sens traditionnel sans base
            légale appropriée et information préalable.
          </p>

          <h2>5. Durée de conservation</h2>
          <p>
            Les données de compte sont conservées pendant la durée d&apos;utilisation du Service, puis archivées ou
            supprimées dans un délai raisonnable après clôture du compte, sous réserve des obligations légales de
            conservation ou de la nécessité de défendre un droit en justice.
          </p>
          <p>
            Les journaux techniques et de sécurité peuvent être conservés pour une durée limitée compatible avec la
            finalité poursuivie et la réglementation applicable.
          </p>

          <h2>6. Transferts hors Union européenne</h2>
          <p>
            Si certains sous-traitants sont situés en dehors de l&apos;Espace économique européen, des garanties
            appropriées (clauses contractuelles types de la Commission européenne ou décision d&apos;adéquation) sont
            mises en œuvre lorsque le transfert est nécessaire.
          </p>

          <h2>7. Sécurité</h2>
          <p>
            L&apos;Éditeur met en œuvre des mesures techniques et organisationnelles appropriées : chiffrement des
            communications lorsque le protocole le permet (HTTPS), contrôle d&apos;accès, sauvegardes, mise à jour des
            composants. Aucun système n&apos;étant infaillible, l&apos;Utilisateur est invité à choisir un mot de passe
            robuste et à activer les options de sécurité proposées (authentification renforcée si disponible).
          </p>

          <h2>8. Vos droits (RGPD)</h2>
          <p>Sous réserve des conditions légales, vous disposez des droits suivants :</p>
          <ul>
            <li>droit d&apos;accès et de rectification des données vous concernant ;</li>
            <li>droit à l&apos;effacement (« droit à l&apos;oubli »), droit à la limitation du traitement ;</li>
            <li>droit à la portabilité lorsque le traitement est automatisé et fondé sur le consentement ou le contrat ;</li>
            <li>droit d&apos;opposition au traitement fondé sur l&apos;intérêt légitime, pour des raisons tenant à votre situation particulière ;</li>
            <li>droit de retirer votre consentement à tout moment pour les traitements qui y sont fondés ;</li>
            <li>droit d&apos;introduire une réclamation auprès de l&apos;autorité de protection des données (en France, la CNIL : <a href="https://www.cnil.fr" target="_blank" rel="noopener noreferrer">cnil.fr</a>).</li>
          </ul>
          <p>
            Pour exercer vos droits, adressez une demande à{' '}
            <a href="mailto:contact@lebrainet.com">contact@lebrainet.com</a> en précisant votre identité et la nature de
            votre demande. Une pièce d&apos;identité peut être demandée en cas de doute légitime sur l&apos;identité du
            demandeur.
          </p>

          <h2>9. Cookies et traceurs</h2>
          <p>
            Le Service peut utiliser des cookies strictement nécessaires au fonctionnement (session, sécurité) et,
            selon votre consentement lorsque la loi l&apos;exige, des cookies ou traceurs de mesure d&apos;audience ou de
            personnalisation. Vous pouvez paramétrer votre navigateur pour refuser certains cookies ; le refus des
            cookies essentiels peut toutefois limiter l&apos;accès à certaines fonctionnalités.
          </p>

          <h2>10. Mineurs</h2>
          <p>
            Le Service n&apos;est pas destiné aux personnes qui n&apos;ont pas l&apos;âge requis pour consentir au
            traitement de leurs données dans leur pays. Si vous avez connaissance qu&apos;un mineur a fourni des
            données sans autorisation parentale le cas échéant, contactez-nous afin que nous puissions prendre les
            mesures appropriées.
          </p>

          <h2>11. Évolution de la politique</h2>
          <p>
            La présente politique peut être mise à jour pour refléter l&apos;évolution du Service ou des obligations
            légales. La date de dernière mise à jour est indiquée en tête de document ; nous vous invitons à la
            consulter régulièrement.
          </p>

          <footer className="legal-prose-footer">
            <p>
              Contact données personnelles :{' '}
              <a href="mailto:contact@lebrainet.com">contact@lebrainet.com</a>
            </p>
          </footer>
        </article>
      </main>

      <PublicLegalStrip />
    </div>
  );
};

export default Privacy;
