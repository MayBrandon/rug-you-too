export function PageLegale({ titre, miseAJour, children }: { titre: string; miseAJour: string; children: React.ReactNode }) {
  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-8 px-5 py-10 sm:px-8 sm:py-16">
      <div className="flex flex-col gap-2">
        <h1 className="font-display text-4xl">{titre}</h1>
        <p className="text-sm text-ink-faint">Dernière mise à jour : {miseAJour}</p>
      </div>
      <div className="flex flex-col gap-8 text-[17px] leading-relaxed text-ink-muted">{children}</div>
    </div>
  );
}

export function Section({ titre, children }: { titre: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="font-display text-2xl text-ink-light">{titre}</h2>
      {children}
    </section>
  );
}
