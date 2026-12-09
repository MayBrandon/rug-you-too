import { ENTREPRISE as E } from "@/lib/entreprise";
import { PageLegale, Section } from "@/components/legal/PageLegale";

export const metadata = { title: "Mentions légales — Rug You Too" };

export default function MentionsLegalesPage() {
  return (
    <PageLegale titre="Mentions légales" miseAJour={E.miseAJour}>
      <Section titre="Éditeur du site">
        <p>
          Le site est édité par <strong className="text-ink-light">{E.exploitant}</strong>, {E.statut.toLowerCase()}, exerçant sous les noms
          commerciaux {E.nomsCommerciaux}.
        </p>
        <ul className="list-disc pl-6">
          <li>SIRET : {E.siret}</li>
          <li>Adresse : {E.adresse}</li>
          <li>Email : {E.email}</li>
          <li>{E.tva}</li>
        </ul>
        <p>Directeur de la publication : {E.exploitant}.</p>
      </Section>
      <Section titre="Hébergement">
        <p>Le site est hébergé par Netlify, Inc., 512 2nd Street, Suite 200, San Francisco, CA 94107, États-Unis. Les données du site (comptes, commandes, messages) sont enregistrées chez Supabase.</p>
      </Section>
      <Section titre="Propriété intellectuelle">
        <p>
          Les textes, images, visuels, créations et la structure du site sont la propriété de l&apos;éditeur, sauf mention contraire. Toute reproduction sans
          autorisation écrite est interdite.
        </p>
      </Section>
      <Section titre="Contact">
        <p>Pour toute question, écris-nous à {E.email} ou via la page contact du site.</p>
      </Section>
    </PageLegale>
  );
}
