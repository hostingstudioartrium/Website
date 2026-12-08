import type { SectionData, SettingsData } from "@artrium/shared";
import { resolveMapPlace } from "@/lib/map";

type Props = {
  content: SectionData<"contact.visit">;
  settings: SettingsData;
};

// The map shows the place from the Google Maps link set in the admin
// (Pages → Contact → Studio Visit), or the studio address if there is no link.
export async function StudioVisit({ content, settings }: Props) {
  const zoom = Number.parseInt(content.mapZoom, 10) || 16;
  const map = await resolveMapPlace(content.mapLink, settings.studioAddress, zoom);

  return (
    <section className="mx-auto max-w-7xl px-6 pb-24 lg:px-10">
      <h2 className="font-display text-3xl tracking-[0.15em] uppercase lg:text-4xl">{content.heading}</h2>
      <p className="mt-4 max-w-xl text-sm leading-relaxed text-muted">{content.body}</p>

      <div className="mt-10 grid gap-6 lg:grid-cols-2">
        <div className="rounded-xl bg-white p-8 shadow-sm">
          <p className="text-sm font-semibold tracking-[0.1em] uppercase">ARTRIUM Studio</p>
          <dl className="mt-6 space-y-5 text-sm">
            <div>
              <dt className="text-[0.5rem] tracking-[0.25em] text-terracotta uppercase">Studio address</dt>
              <dd className="mt-1 whitespace-pre-line">{settings.studioAddress}</dd>
            </div>
            <div>
              <dt className="text-[0.5rem] tracking-[0.25em] text-terracotta uppercase">Visiting hours</dt>
              <dd className="mt-1">{content.hours}</dd>
            </div>
          </dl>

          {map && (
            <a
              href={map.directionsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-8 inline-block rounded-full border border-terracotta px-6 py-2.5 text-sm tracking-[0.2em] text-terracotta uppercase transition-colors hover:bg-terracotta hover:text-white"
            >
              Get directions
            </a>
          )}
        </div>
<div className="min-h-72 overflow-hidden rounded-3xl border-[6px] border-white bg-white shadow-lg lg:h-full">
        
          {map ? (
            <iframe
              src={map.embedUrl}
              title={`Map showing ${map.label}`}
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              className="h-full min-h-72 w-full border-0"
            />
          ) : (
            <p className="grid h-full min-h-72 place-items-center text-sm text-muted">Add a Google Maps link in the admin.</p>
          )}
        </div>
      </div>
    </section>
  );
}