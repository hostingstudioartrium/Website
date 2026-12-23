/** An email that is already written; the visitor only has to press Send. */
export type EmailDraft = { to: string; subject: string; body: string };

/** Opens the visitor's own email app. */
export function mailtoUrl({ to, subject, body }: EmailDraft): string {
  // Email links need \r\n for a new line, and %20 (not +) for a space.
  return `mailto:${to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body.replace(/\n/g, "\r\n"))}`;
}

/** Opens Gmail in the browser, on a new email. */
export function gmailUrl({ to, subject, body }: EmailDraft): string {
  return `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(to)}&su=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

/**
 * Computers: Gmail in a new tab. Phones and tablets: their email app (the Gmail app where that is the chosen one),
 * because Gmail's website does not fill in the email there. Call it straight from a click, or the browser blocks the tab.
 */
export function openEmail(draft: EmailDraft): void {
  if (window.matchMedia("(pointer: coarse)").matches) window.location.href = mailtoUrl(draft);
  else window.open(gmailUrl(draft), "_blank", "noopener");
}
