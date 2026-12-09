import { ENTREPRISE as E } from "@/lib/entreprise";
import { PageLegale, Section } from "@/components/legal/PageLegale";

export const metadata = { title: "Conditions générales de vente — Rug You Too" };

export default function CgvPage() {
  return (
    <PageLegale titre="Conditions générales de vente" miseAJour={E.miseAJour}>
      <Section titre="1. Vendeur et champ d'application">
        <p>
          Les présentes conditions générales de vente (CGV) s&apos;appliquent à toute commande passée sur ce site auprès de {E.exploitant}, {E.statut.toLowerCase()},
          SIRET {E.siret}, {E.adresse}, email {E.email} (le « vendeur »), par un client consommateur (le « client »). En commandant, le client reconnaît les avoir
          lues et acceptées.
        </p>
      </Section>

      <Section titre="2. Produits">
        <p>Le site propose deux types de produits, tous des tapis tuftés à la main :</p>
        <ul className="list-disc pl-6">
          <li>des articles de la boutique, présentés avec leur description, leur photo et leur prix ;</li>
          <li>des tapis sur mesure (voiture, sol, mur, bureau), réalisés sur devis d&apos;après la configuration choisie par le client (taille, forme, couleurs, image ou texte fournis).</li>
        </ul>
        <p>
          Le tapis étant fabriqué à la main, de légères variations de teinte, de relief et de dimensions par rapport aux photos ou à l&apos;aperçu sont normales
          et ne constituent pas un défaut.
        </p>
      </Section>

      <Section titre="3. Commande">
        <p>
          <strong className="text-ink-light">Articles de la boutique :</strong> le client ajoute les articles au panier, renseigne ses coordonnées et son adresse de
          livraison, valide les présentes CGV, puis règle sa commande. La commande est ferme une fois le paiement confirmé.
        </p>
        <p>
          <strong className="text-ink-light">Tapis sur mesure :</strong> le client envoie sa demande avec le configurateur, gratuitement et sans engagement. Le vendeur
          lui propose un devis (prix et délai). La commande devient ferme lorsque le client accepte le devis sur le site. Toute modification de la configuration
          après acceptation fait l&apos;objet d&apos;un nouveau devis.
        </p>
        <p>
          Le vendeur peut refuser une commande ou une demande contraire à la loi, aux droits d&apos;un tiers (marque, droit d&apos;auteur, image d&apos;une personne) ou
          techniquement irréalisable.
        </p>
      </Section>

      <Section titre="4. Prix">
        <p>
          Les prix sont indiqués en euros. {E.tva}. Les frais de livraison éventuels sont communiqués au client avant le paiement. Pour un tapis sur mesure, le prix est
          celui du devis accepté.
        </p>
      </Section>

      <Section titre="5. Paiement">
        <p>
          Le paiement s&apos;effectue en ligne par carte bancaire, via le service de paiement sécurisé SumUp, ou selon les modalités convenues par écrit avec le vendeur.
          Le vendeur n&apos;a jamais accès aux numéros de carte bancaire. Le vendeur peut suspendre la fabrication tant que le paiement n&apos;est pas reçu.
        </p>
      </Section>

      <Section titre="6. Fabrication et livraison">
        <p>
          Les délais de fabrication et de livraison sont indiqués sur le devis ou la fiche de l&apos;article. Ce sont des délais indicatifs, qui courent à partir de la
          confirmation du paiement. Le vendeur informe le client en cas de difficulté.
        </p>
        <p>
          En cas de retard, le client peut, selon l&apos;article L216-2 du Code de la consommation, demander au vendeur de livrer dans un délai supplémentaire raisonnable,
          puis résoudre le contrat si la livraison n&apos;a pas lieu à l&apos;issue de ce délai.
        </p>
        <p>
          Le client vérifie le colis à la réception et signale par écrit toute anomalie ou tout dommage de transport dans les meilleurs délais, avec des photos.
        </p>
      </Section>

      <Section titre="7. Droit de rétractation">
        <p>
          Pour les articles de la boutique qui ne sont pas personnalisés, le client dispose de 14 jours à compter de la réception pour se rétracter, sans avoir à se justifier
          (article L221-18 du Code de la consommation). Il informe le vendeur par email à {E.email} et renvoie l&apos;article neuf, dans son état d&apos;origine, à ses frais. Le
          remboursement intervient au plus tard 14 jours après que le vendeur a été informé de la rétractation, et au plus tôt à la réception du retour.
        </p>
        <p>
          <strong className="text-ink-light">Exception :</strong> le droit de rétractation ne s&apos;applique pas aux biens confectionnés selon les spécifications du client
          ou nettement personnalisés (article L221-28 3° du Code de la consommation). C&apos;est le cas des tapis sur mesure et des articles personnalisés (couleurs ou
          éléments choisis par le client).
        </p>
      </Section>

      <Section titre="8. Garanties légales">
        <p>
          Le vendeur répond de la garantie légale de conformité (articles L217-3 et suivants du Code de la consommation) et de la garantie des vices cachés (articles 1641
          et suivants du Code civil). Ces garanties s&apos;appliquent même pour un tapis sur mesure. Pour les faire jouer, le client contacte le vendeur à {E.email} avec des
          photos du défaut.
        </p>
      </Section>

      <Section titre="9. Contenus fournis par le client">
        <p>
          Le client qui envoie un logo, une photo, un dessin ou un texte garantit qu&apos;il détient les droits nécessaires pour les faire reproduire sur un tapis, et
          que ces contenus ne portent atteinte à aucun droit de tiers et ne sont ni illicites ni choquants. Il dégage le vendeur de toute responsabilité à ce sujet. Le
          vendeur utilise ces contenus uniquement pour réaliser la commande.
        </p>
      </Section>

      <Section titre="10. Données personnelles">
        <p>
          Les données du client sont utilisées pour traiter sa commande, dans les conditions décrites dans la{" "}
          <a href="/confidentialite" className="text-accent-teal underline">politique de confidentialité</a>.
        </p>
      </Section>

      <Section titre="11. Médiation et litiges">
        <p>
          En cas de litige, le client contacte d&apos;abord le vendeur à {E.email} pour chercher une solution amiable. À défaut, il peut recourir gratuitement à un médiateur
          de la consommation : <strong className="text-ink-light">[nom et coordonnées du médiateur — à compléter]</strong>.
        </p>
        <p>Les présentes CGV sont soumises au droit français. Les juridictions compétentes sont déterminées selon les règles légales applicables aux consommateurs.</p>
      </Section>
    </PageLegale>
  );
}
