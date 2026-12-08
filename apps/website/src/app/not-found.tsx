import Link from "next/link";
import { PageFooter } from "@/components/layout/PageFooter";

export default function NotFound() {
  return (
    <main className="flex flex-1 flex-col">
      <section className="flex flex-1 flex-col items-center justify-center px-6 pt-32 pb-24 text-center">
        <p className="font-display text-7xl text-terracotta">404</p>
        <h1 className="font-display mt-6 text-3xl tracking-wide uppercase">This space could not be found</h1>
        <p className="mt-4 max-w-md text-sm text-muted">
          The page you are looking for may have moved. Return home to continue exploring ARTRIUM.
        </p>
        <Link
          href="/"
          className="mt-10 rounded-full bg-terracotta px-6 py-2.5 text-sm tracking-[0.2em] text-white uppercase transition-colors hover:bg-ink"
        >
          Back to home
        </Link>
      </section>
      <PageFooter />
    </main>
  );
}


