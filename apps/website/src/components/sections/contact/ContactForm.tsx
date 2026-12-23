"use client";

import { useState, type FormEvent } from "react";
import type { SectionData } from "@artrium/shared";
import { MediaFrame } from "@/components/media/MediaFrame";
import { mailtoUrl, openEmail, type EmailDraft } from "@/lib/email";

type Props = { content: SectionData<"contact.form">; studioEmail: string };

const fieldClass =
  "mt-2 w-full rounded-lg border border-ink/10 bg-sand/60 px-4 py-3 text-sm outline-none transition-colors focus:border-terracotta";

/** The email, written from what was typed. Empty fields are left out. */
function writeEmail(form: FormData, to: string): EmailDraft {
  const typed = (field: string) => String(form.get(field) ?? "").trim();
  const details = [
    ["Name", typed("name")],
    ["Phone", typed("phone")],
    ["Email", typed("email")],
  ].filter(([, value]) => value);
  return {
    to,
    subject: `Enquiry from ${typed("name")}`,
    body: [
      "Hello ARTRIUM Studio,",
      typed("message") || "I would like to talk to you about a project.",
      details.map(([label, value]) => `${label}: ${value}`).join("\n"),
    ].join("\n\n"),
  };
}

export function ContactForm({ content, studioEmail }: Props) {
  const [draft, setDraft] = useState<EmailDraft | null>(null);

  // Nothing is sent from here: the visitor's own email opens with the message written, and they press Send there.
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const email = writeEmail(new FormData(event.currentTarget), studioEmail);
    openEmail(email);
    setDraft(email);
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
              Phone number <span className="text-muted">(optional)</span>
            </label>
            <input
              id="phone"
              name="phone"
              type="tel"
              autoComplete="tel"
              pattern="[+]?[0-9 \(\)\-]{7,20}"
              title="Please type a phone number, for example +91 98765 43210, or leave this empty."
              className={fieldClass}
            />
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
            {/* The text travels inside a link, and a very long link does not open. */}
            <textarea id="message" name="message" rows={5} maxLength={1000} className={fieldClass} />
          </div>

          <button
            type="submit"
            className="w-full rounded-lg bg-terracotta py-4 text-sm tracking-[0.3em] text-white uppercase transition-colors hover:bg-ink"
          >
            Continue to email
          </button>

          {draft && (
            <p role="status" className="text-center text-sm leading-relaxed text-muted">
              Your email is written. Press Send there to reach us.
              <br />
              Nothing opened, or not using Gmail?{" "}
              <a href={mailtoUrl(draft)} className="text-terracotta underline underline-offset-4">
                Open your email app
              </a>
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

