type StatementBandProps = {
  title: string;
  subtitle?: string;
};

// Full-width terracotta statement used across pages.
export function StatementBand({ title, subtitle }: StatementBandProps) {
  return (
    <section className="bg-terracotta px-6 py-16 text-center text-white">
      <p className="font-display text-2xl tracking-[0.2em] uppercase lg:text-3xl">{title}</p>
      {subtitle && <p className="mx-auto mt-4 max-w-2xl text-sm leading-relaxed text-white/90">{subtitle}</p>}
    </section>
  );
}

