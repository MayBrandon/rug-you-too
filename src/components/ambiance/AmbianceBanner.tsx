import Link from "next/link";
import { AMBIANCES_INFOS, type Ambiance } from "@/lib/ambiance-config";

export function AmbianceBanner({ ambiance }: { ambiance: Ambiance }) {
  const info = AMBIANCES_INFOS[ambiance];
  if (!info.message) return null;

  return (
    <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 bg-accent-pink px-4 py-2 text-center text-sm font-bold uppercase tracking-wide text-base-950">
      <span>{info.message}</span>
      <Link href={info.lien} className="underline underline-offset-2">
        {info.lienLabel}
      </Link>
    </div>
  );
}
