import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowUpRight, Mail, MapPin, Phone } from "lucide-react";
import type { SectionData, SettingsData } from "@artrium/shared";
import { FooterAnimation } from "@/components/media/FooterAnimation";
import { Rise } from "@/components/animations/Rise";
import { mediaUrl } from "@/lib/media";

type Props = {
  content: SectionData<"global.footer">;
  settings: SettingsData;
  /** The header's menu links (admin: Global, Header). Explore shows the same pages, so the two always match. */
  nav: SectionData<"global.header">["nav"];
};

// Line icons for the social links (lucide-react no longer ships brand icons).
const iconProps = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.6,
  strokeLinecap: "round",
  strokeLinejoin: "round",
} as const;
const socialIcons: Record<string, ReactNode> = {
  Instagram: (
    <svg viewBox="0 0 24 24" {...iconProps}>
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.5" cy="6.5" r="0.6" fill="currentColor" />
    </svg>
  ),
  LinkedIn: (
    <svg viewBox="0 0 24 24" {...iconProps}>
      <path d="M4 9h3.5v11H4zM5.75 3.5a1.75 1.75 0 1 1 0 3.5 1.75 1.75 0 0 1 0-3.5zM10.5 9H14v1.6c.6-1 1.8-1.9 3.5-1.9 2.6 0 3.5 1.7 3.5 4.4V20h-3.5v-6c0-1.3-.4-2.3-1.7-2.3-1.4 0-1.8 1-1.8 2.3v6h-3.5z" />
    </svg>
  ),
  YouTube: (
    <svg viewBox="0 0 24 24" {...iconProps}>
      <rect x="2.5" y="5" width="19" height="14" rx="4" />
      <path d="M10 9l5 3-5 3z" />
    </svg>
  ),
  Email: <Mail strokeWidth={1.6} />,
};
/** A link typed in the admin, with https:// added when it was left out. Null when empty (or not sent by an older API). */
function webLink(value: string | undefined): string | null {
  const link = value?.trim();
  if (!link) return null;
  return /^https?:\/\//i.test(link) ? link : `https://${link}`;
}

// Figma (1440 frame, 626px tall; sizes in vw = px / 14.4). Desktop places every block where the design has it.
// Phones: one screen tall. Heading, then the line animation, then Explore and Connect side by side, then Get in touch.
export function SiteFooter({ content, settings, nav }: Props) {
  const social = [
    { name: "Instagram", href: webLink(content.instagram) },
    { name: "LinkedIn", href: webLink(content.linkedin) },
    { name: "YouTube", href: webLink(content.youtube) },
    { name: "Email", href: `mailto:${settings.studioEmail}` },
  ];
  const explore = Array.isArray(nav) ? nav.filter((item) => item.label.trim()) : [];
  const [firstLine, ...restLines] = content.heading.split("\n");
  const video = mediaUrl(content.animationVideo);

  return (
    <footer className="font-body relative bg-linen px-6 pt-10 pb-6 text-[#211c18] lg:h-[calc(var(--u)*43.5)] lg:p-0">
      {/* Desktop: the design is 100 units wide (1 unit = --u). Centre that box in the window, so the footer is in the
          middle whatever the window size or shape. Its blocks are placed inside this box. */}
      <div className="lg:relative lg:mx-auto lg:h-full lg:w-[calc(var(--u)*100)]">
      {/* Heading: "Let's Create" in ink, the second line in italic rust, with a thin line underneath. */}
      <div className="lg:absolute lg:top-[calc(var(--u)*1.74)] lg:left-[calc(var(--u)*9)]">
        <h2 className="font-display inline-block border-b border-ink/20 pb-3 text-5xl leading-none capitalize lg:pb-[calc(var(--u)*0.9)] lg:text-[calc(var(--u)*5)]">
          <Rise>{firstLine}</Rise>
          <Rise delay={0.12} className="text-rust italic">
            {restLines.join(" ")}
          </Rise>
        </h2>
      </div>

      <Link
        href="/contact/"
        className="mt-6 flex h-12 w-56 items-center justify-between rounded-full bg-rust px-6 text-sm text-white transition-colors hover:bg-ink lg:absolute lg:top-[calc(var(--u)*15.4)] lg:left-[calc(var(--u)*9)] lg:mt-0 lg:h-[calc(var(--u)*3.6)] lg:w-[calc(var(--u)*17.7)] lg:px-[calc(var(--u)*2.2)] lg:text-[calc(var(--u)*1.11)]"
      >
        {content.cta}
        <ArrowUpRight
          aria-hidden="true"
          className="size-4 lg:size-[calc(var(--u)*1.2)]"
          strokeWidth={2}
        />
      </Link>

      {/* Divider between the heading and the sketch. */}
      <div
        aria-hidden="true"
        className="hidden border-l border-ink/15 lg:absolute lg:top-[calc(var(--u)*2)] lg:left-[calc(var(--u)*36.9)] lg:block lg:h-[calc(var(--u)*17.6)]"
      />

      {/* The animation: uploaded in the admin, or the built-in line drawing. On phones it is a short band between the button and the columns.
          A video gets a taller box, because videos are less wide than the drawing. */}
      <div
        className={`mt-6 w-full lg:absolute lg:left-[calc(var(--u)*46)] lg:mt-0 lg:w-[calc(var(--u)*39.2)] ${
          video
            ? "h-40 lg:top-[calc(var(--u)*1.6)] lg:h-[calc(var(--u)*20.6)]"
            : "h-20 lg:top-[calc(var(--u)*2.9)] lg:h-[calc(var(--u)*14.9)]"
        }`}
      >
        <FooterAnimation video={video} safariVideo={mediaUrl(content.animationVideoSafari)} image={mediaUrl(content.animationImage)} />
      </div>

      {/* Divider lines, desktop only. */}
      <div
        aria-hidden="true"
        className="hidden border-l border-ink/15 lg:absolute lg:top-[calc(var(--u)*24.3)] lg:left-[calc(var(--u)*34.4)] lg:block lg:h-[calc(var(--u)*14.45)]"
      />
      <div
        aria-hidden="true"
        className="hidden border-l border-ink/15 lg:absolute lg:top-[calc(var(--u)*24.3)] lg:left-[calc(var(--u)*61.2)] lg:block lg:h-[calc(var(--u)*14.45)]"
      />

      {/* Phones: the three columns sit in a 2-column grid (Get in touch spans both). Desktop: lg:contents removes this
          wrapper, so each column is positioned on the page as before. */}
      <div className="mt-8 grid grid-cols-2 gap-x-6 gap-y-7 lg:contents">
        {/* Same row spacing as Connect, so the rows of the two columns line up. */}
        <FooterColumn title="Explore" className="lg:left-[calc(var(--u)*12.6)]" gap="lg:gap-[calc(var(--u)*2)]">
          {explore.map((item) => (
            <Link key={`${item.href}-${item.label}`} href={item.href} className="leading-none hover:text-terracotta">
              {item.label}
            </Link>
          ))}
        </FooterColumn>

        <FooterColumn title="Connect" className="lg:left-[calc(var(--u)*43.75)]" gap="lg:gap-[calc(var(--u)*2)]">
          {social.map((item) => (
            <span key={item.name} className="flex items-center gap-3 leading-none lg:gap-[calc(var(--u)*1)]">
              <span aria-hidden="true" className="size-4 shrink-0 lg:size-[calc(var(--u)*1.15)] [&>svg]:size-full">
                {socialIcons[item.name]}
              </span>
              {item.href ? (
                <a href={item.href} className="hover:text-terracotta" {...(item.href.startsWith("http") && { target: "_blank", rel: "noopener noreferrer" })}>
                  {item.name}
                </a>
              ) : (
                item.name
              )}
            </span>
          ))}
        </FooterColumn>

        <FooterColumn title="Get in touch" className="col-span-2 lg:left-[calc(var(--u)*65.7)]" gap="lg:gap-[calc(var(--u)*1.8)]">
          <ContactLine icon={<Mail />}>
            <a href={`mailto:${settings.studioEmail}`} className="hover:text-terracotta">
              {settings.studioEmail}
            </a>
          </ContactLine>
          <ContactLine icon={<Phone />}>
            <a href={`tel:${settings.studioPhone.replace(/[^+\d]/g, "")}`} className="hover:text-terracotta">
              {settings.studioPhone}
            </a>
          </ContactLine>
          <ContactLine icon={<MapPin />}>
            <span className="block text-sm leading-[1.5] whitespace-pre-line lg:w-[calc(var(--u)*16)] lg:max-w-none lg:text-[calc(var(--u)*1.11)]">
              {settings.studioAddress}
            </span>
          </ContactLine>
        </FooterColumn>
      </div>

      {/* Bottom line, copyright and legal links: 146px in from both edges. */}
      <div className="mt-8 flex flex-col gap-3 border-t border-ink/15 pt-5 text-[0.65rem] tracking-[0.2em] text-[#5b5550] uppercase sm:flex-row sm:justify-between lg:absolute lg:inset-x-[calc(var(--u)*10.1)] lg:top-[calc(var(--u)*38.7)] lg:mt-0 lg:pt-[calc(var(--u)*2.3)] lg:text-[calc(var(--u)*0.83)]">
        <span>{content.copyright}</span>
        <span>
          Privacy Policy{" "}
          <span className="mx-2 text-ink/30 lg:mx-[calc(var(--u)*0.8)]">/</span> Terms
        </span>
      </div>
      </div>
    </footer>
  );
}

function FooterColumn({
  title,
  className,
  gap,
  children,
}: {
  title: string;
  className: string;
  gap: string;
  children: ReactNode;
}) {
  return (
    <div
      className={`flex flex-col gap-3 text-base lg:absolute lg:top-[calc(var(--u)*24.3)] lg:text-[calc(var(--u)*1.25)] ${gap} ${className}`}
    >
      <h3 className="mb-1 text-xs leading-none tracking-[0.2em] text-terracotta uppercase lg:mb-[calc(var(--u)*0.1)] lg:text-[calc(var(--u)*0.83)]">
        {title}
      </h3>
      {children}
    </div>
  );
}

function ContactLine({
  icon,
  children,
}: {
  icon: ReactNode;
  children: ReactNode;
}) {
  return (
    <span className="flex items-start gap-3 leading-none lg:gap-[calc(var(--u)*1)]">
      <span
        aria-hidden="true"
        className="size-4 shrink-0 text-terracotta lg:size-[calc(var(--u)*1.15)] [&>svg]:size-full [&>svg]:stroke-[1.6]"
      >
        {icon}
      </span>
      {children}
    </span>
  );
}