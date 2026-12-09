import { AMBIANCES_INFOS, type Ambiance } from "@/lib/ambiance-config";

const NOMBRE = 22;

/** Particules décoratives (neige, confettis, cœurs) : pures animations CSS, sans clic. */
export function AmbianceFx({ ambiance }: { ambiance: Ambiance }) {
  const symbole = AMBIANCES_INFOS[ambiance].particule;
  if (!symbole) return null;

  const monte = ambiance === "saint-valentin";
  const couleur = ambiance === "noel" ? "text-white" : ambiance === "nouvel-an" ? "text-accent-pink" : "text-accent-pink";

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-40 overflow-hidden">
      {Array.from({ length: NOMBRE }).map((_, i) => {
        const taille = 10 + ((i * 7) % 16);
        return (
          <span
            key={i}
            className={`ambiance-particule ${couleur}`}
            style={{
              left: `${(i * 97) % 100}%`,
              fontSize: `${taille}px`,
              opacity: 0.8,
              animationName: monte ? "ambiance-monte" : "ambiance-chute",
              animationDuration: `${9 + ((i * 5) % 9)}s`,
              animationDelay: `-${(i * 3) % 14}s`,
              ["--derive" as string]: `${((i % 5) - 2) * 18}px`,
            }}
          >
            {symbole}
          </span>
        );
      })}
    </div>
  );
}
