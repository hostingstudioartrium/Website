"use client";

import { mailtoUrl, openEmail } from "@/lib/email";

type Props = { email: string; className?: string };

/** The studio's email address: a click opens a new email with the first lines already written. */
export function EmailLink({ email, className }: Props) {
  const draft = {
    to: email,
    subject: "Enquiry for ARTRIUM Studio",
    body: "Hello ARTRIUM Studio,\n\nI would like to talk to you about a project.\n\nName: \nPhone (optional): ",
  };
  return (
    <a
      href={mailtoUrl(draft)}
      onClick={(event) => {
        event.preventDefault();
        openEmail(draft);
      }}
      className={className}
    >
      {email}
    </a>
  );
}
