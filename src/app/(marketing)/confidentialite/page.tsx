import { ENTREPRISE as E } from "@/lib/entreprise";
import { PageLegale, Section } from "@/components/legal/PageLegale";

export const metadata = { title: "Politique de confidentialité — Rug You Too" };

export default function ConfidentialitePage() {
  return (
    <PageLegale titre="Politique de confidentialité" miseAJour={E.miseAJour}>
      <Section titre="Qui est responsable de tes données ?">
        <p>
          {E.exploitant}, {E.statut.toLowerCase()}, SIRET {E.siret}, {E.adresse}. Contact : {E.email}.
        </p>
      </Section>

      <Section titre="Quelles données et pourquoi ?">
        <ul className="list-disc pl-6">
          <li><strong className="text-ink-light">Compte :</strong> email, mot de passe (stocké chiffré), nom et téléphone si tu les renseignes, pour te connecter et suivre tes demandes.</li>
          <li><strong className="text-ink-light">Demande de devis et commande :</strong> configuration choisie, images et textes envoyés, nom, prénom, adresse, téléphone, email, pour fabriquer et livrer ta commande.</li>
          <li><strong className="text-ink-light">Formulaire de contact :</strong> nom, email, téléphone, message et images, pour te répondre.</li>
        </ul>
        <p>
          Bases légales : l&apos;exécution de ta commande ou de ta demande, le respect des obligations légales (comptabilité, garanties) et, pour répondre à tes messages,
          mon intérêt légitime à te répondre.
        </p>
      </Section>

      <Section titre="Qui reçoit ces données ?">
        <p>
          Seul l&apos;éditeur y accède. Pour faire fonctionner le site, des prestataires les hébergent ou les traitent pour notre compte : Supabase (base de données et
          stockage des fichiers), Netlify (hébergement du site) et SumUp (paiement par carte : tes données bancaires sont saisies chez SumUp, jamais sur ce site). Je ne vends
          pas tes données.
        </p>
      </Section>

      <Section titre="Combien de temps ?">
        <p>
          Les données de commande sont conservées le temps nécessaire à la gestion de la commande et des garanties, puis pour la durée imposée par les obligations comptables
          (jusqu&apos;à 10 ans pour les factures). Les messages de contact sont supprimés quand ils ne sont plus utiles. Un compte supprimé à ta demande est effacé, sous réserve
          de ces obligations.
        </p>
      </Section>

      <Section titre="Cookies">
        <p>
          Le site utilise uniquement des éléments techniques nécessaires à son fonctionnement : ta session de connexion et ton panier (enregistré sur ton appareil). Il n&apos;utilise
          aucun cookie publicitaire ni outil de suivi, donc aucun bandeau de consentement n&apos;est nécessaire.
        </p>
      </Section>

      <Section titre="Tes droits">
        <p>
          Tu peux demander l&apos;accès, la rectification, l&apos;effacement, la limitation ou la portabilité de tes données, et t&apos;opposer à leur traitement, en écrivant à {E.email}.
          Si tu estimes que tes droits ne sont pas respectés, tu peux saisir la CNIL (cnil.fr).
        </p>
      </Section>
    </PageLegale>
  );
}
