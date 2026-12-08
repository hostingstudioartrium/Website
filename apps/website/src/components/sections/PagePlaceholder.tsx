import Link from "next/link";
import { PageFooter } from "@/components/layout/PageFooter";

type PagePlaceholderProps = {
  eyebrow: string;
  title: string;
  description: string;
};

// Temporary page for routes whose design has not been provided yet.
export function PagePlaceholder({ eyebrow, title, description }: PagePlaceholderProps) {
  return (
    <main className="flex flex-1 flex-col">
      <section className="flex flex-1 flex-col items-center justify-center px-6 pt-32 pb-24 text-center">
        <p className="text-sm tracking-[0.3em] text-terracotta uppercase">{eyebrow}</p>
        <h1 className="font-display mt-6 text-5xl tracking-wide uppercase lg:text-6xl">{title}</h1>
        <p className="mt-6 max-w-md text-sm leading-relaxed text-muted">{description}</p>
        <Link
          href="/"
          className="mt-10 rounded-full border border-terracotta px-6 py-2.5 text-sm tracking-[0.2em] text-terracotta uppercase transition-colors hover:bg-terracotta hover:text-white"
        >
          Back to home
        </Link>
      </section>
      <PageFooter />
    </main>
  );
}


