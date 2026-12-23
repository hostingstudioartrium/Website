"use client";

import { useState, type FormEvent } from "react";
import type { SectionData } from "@artrium/shared";
import { MediaFrame } from "@/components/media/MediaFrame";

type Props = { content: SectionData<"contact.form"> };

const fieldClass =
  "mt-2 w-full rounded-lg border border-ink/10 bg-sand/60 px-4 py-3 text-sm outline-none transition-colors focus:border-terracotta";

export function ContactForm({ content }: Props) {
  const [notice, setNotice] = useState<string | null>(null);

  // The API has no contact endpoint yet. Until one exists, submitting only shows this notice
  // and nothing is sent anywhere.
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setNotice("Thank you. The contact form is not connected to the studio inbox yet, so your message was not sent.");
  }

  return (
    <section className="mx-auto grid max-w-7xl gap-12 px-6 py-16 lg:grid-cols-2 lg:items-center lg:px-10">
      <MediaFrame image={content.image} label="Studio sketch" className="aspect-[4/5] rounded-none" tone="light" />

      <div>
        <p className="text-center text-sm tracking-[0.3em] text-terracotta uppercase">{content.eyebrow}</p>
        <h2 className="font-display mt-4 text-center text-4xl tracking-[0.15em] uppercase lg:text-5xl">{content.heading}</h2>

        <form onSubmit={handleSubmit} className="mx-auto mt-10 max-w-md space-y-5">
          <div>
            <label htmlFor="name" className="text-sm">
              Your name
            </label>
            <input id="name" name="name" type="text" required autoComplete="name" className={fieldClass} />
          </div>
          <div>
            <label htmlFor="phone" className="text-sm">
              Phone number
            </label>
            <input id="phone" name="phone" type="tel" autoComplete="tel" className={fieldClass} />
          </div>
          <div>
            <label htmlFor="email" className="text-sm">
              Email address
            </label>
            <input id="email" name="email" type="email" required autoComplete="email" className={fieldClass} />
          </div>
          <div>
            <label htmlFor="message" className="text-sm">
              Message <span className="text-muted">(optional)</span>
            </label>
            <textarea id="message" name="message" rows={5} className={fieldClass} />
          </div>

          <button
            type="submit"
            className="w-full rounded-lg bg-terracotta py-4 text-sm tracking-[0.3em] text-white uppercase transition-colors hover:bg-ink"
          >
            Send message
          </button>

          {notice && (
            <p role="status" className="text-center text-sm text-muted">
              {notice}
            </p>
          )}
        </form>
      </div>

      {content.belowImage && (
        // As wide as the form above and the cards below it.
        <MediaFrame image={content.belowImage} label="Studio sketch" className="col-span-full aspect-[4/3] w-full rounded-none lg:aspect-video" tone="light" />
      )}
    </section>
  );
}

