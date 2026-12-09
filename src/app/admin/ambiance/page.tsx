import { getAmbiance } from "@/lib/ambiance";
import { AmbianceForm } from "@/components/admin/ambiance/AmbianceForm";

export const dynamic = "force-dynamic";

export default async function AdminAmbiancePage() {
  const actuelle = await getAmbiance();
  return (
    <div className="flex flex-col gap-6">
      <h1 className="font-display text-3xl">Ambiance du site</h1>
      <p className="text-ink-muted">
        Choisis une ambiance : les couleurs, le bandeau en haut et l&apos;animation changent sur tout le site,
        tout de suite. Choisis « Aucune » pour revenir à la normale.
      </p>
      <AmbianceForm actuelle={actuelle} />
    </div>
  );
}
