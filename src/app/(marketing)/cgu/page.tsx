import { ENTREPRISE as E } from "@/lib/entreprise";
import { PageLegale, Section } from "@/components/legal/PageLegale";

export const metadata = { title: "Conditions générales d'utilisation — Rug You Too" };

export default function CguPage() {
  return (
    <PageLegale titre="Conditions générales d'utilisation" miseAJour={E.miseAJour}>
      <Section titre="1. Objet">
        <p>
          Les présentes conditions générales d&apos;utilisation (CGU) encadrent l&apos;accès et l&apos;utilisation du site Rug You Too, édité par {E.exploitant} (voir les mentions
          légales). Utiliser le site vaut acceptation des CGU. Les achats sont régis, en plus, par les conditions générales de vente.
        </p>
      </Section>

      <Section titre="2. Accès au site">
        <p>
          Le site est accessible gratuitement à toute personne disposant d&apos;un accès à internet. Le vendeur s&apos;efforce de le garder disponible, mais ne garantit pas un accès
          continu : le site peut être interrompu pour maintenance, mise à jour ou raison technique, sans que cela ouvre droit à indemnité.
        </p>
      </Section>

      <Section titre="3. Compte client">
        <p>
          Certaines fonctions (demande de devis, commande, suivi) demandent de créer un compte. L&apos;utilisateur fournit des informations exactes, les tient à jour et garde
          son mot de passe confidentiel. Toute action faite depuis son compte est présumée faite par lui. Il prévient le vendeur sans attendre en cas d&apos;usage frauduleux. Il
          peut demander la suppression de son compte à {E.email}.
        </p>
      </Section>

      <Section titre="4. Contenus envoyés par l'utilisateur">
        <p>
          L&apos;utilisateur peut envoyer des images et des textes (demande de devis, personnalisation, formulaire de contact). Il garantit qu&apos;il a le droit de les utiliser et
          qu&apos;ils ne sont pas illicites, contrefaisants, haineux, violents ou contraires à l&apos;ordre public. Le vendeur peut refuser ou supprimer tout contenu qui ne respecte pas
          ces règles.
        </p>
      </Section>

      <Section titre="5. Usages interdits">
        <p>
          Il est interdit de perturber le fonctionnement du site, de chercher à accéder à des données qui ne sont pas les siennes, d&apos;envoyer des messages en masse ou
          frauduleux, ou d&apos;utiliser le site pour une activité illégale. Le vendeur peut suspendre ou supprimer un compte en cas de manquement.
        </p>
      </Section>

      <Section titre="6. Propriété intellectuelle">
        <p>
          Le site, ses textes, ses visuels et ses créations sont protégés. Toute reproduction ou réutilisation sans autorisation écrite de l&apos;éditeur est interdite. Les
          contenus envoyés par l&apos;utilisateur restent sa propriété.
        </p>
      </Section>

      <Section titre="7. Responsabilité">
        <p>
          Le vendeur met tout en œuvre pour que les informations du site soient exactes, mais ne peut garantir l&apos;absence d&apos;erreur. Les couleurs affichées à l&apos;écran peuvent
          différer légèrement du rendu réel. Le vendeur n&apos;est pas responsable des dommages liés à l&apos;usage d&apos;internet (indisponibilité, virus, mauvaise connexion) ni du contenu
          des sites tiers vers lesquels le site renvoie.
        </p>
      </Section>

      <Section titre="8. Données personnelles">
        <p>
          Le traitement des données est détaillé dans la <a href="/confidentialite" className="text-accent-teal underline">politique de confidentialité</a>.
        </p>
      </Section>

      <Section titre="9. Modification des CGU et droit applicable">
        <p>
          Le vendeur peut modifier les CGU à tout moment ; la version en ligne est celle qui s&apos;applique. Les CGU sont soumises au droit français. Pour toute question :
          {" "}{E.email}.
        </p>
      </Section>
    </PageLegale>
  );
}
