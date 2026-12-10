import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowUpRight, Mail, MapPin, Phone } from "lucide-react";
import type { SectionData, SettingsData } from "@artrium/shared";
import { LineSketch } from "@/components/media/LineSketch";
import { Rise } from "@/components/animations/Rise";

type Props = {
  content: SectionData<"global.footer">;
  settings: SettingsData;
};

const explore = [
  { label: "Home", href: "/" },
  { label: "About", href: "/" },
  { label: "Work", href: "/work/" },
  { label: "Journal", href: "/journal/" },
];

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
const social = ["Instagram", "LinkedIn", "YouTube", "Email"];

// Figma (1440 frame, 626px tall; sizes in vw = px / 14.4). Desktop places every block where the design has it.
// Phones: one screen tall. Heading, then the line animation, then Explore and Connect side by side, then Get in touch.
export function SiteFooter({ content, settings }: Props) {
  const [firstLine, ...restLines] = content.heading.split("\n");

  return (
    <footer className="font-body relative bg-linen px-6 pt-10 pb-6 text-[#211c18] lg:h-[43.5vw] lg:p-0">
      {/* Heading: "Let's Create" in ink, the second line in italic rust, with a thin line underneath. */}
      <div className="lg:absolute lg:top-[1.74vw] lg:left-[9vw]">
        <h2 className="font-display inline-block border-b border-ink/20 pb-3 text-5xl leading-none capitalize lg:pb-[0.9vw] lg:text-[5vw]">
          <Rise>{firstLine}</Rise>
          <Rise delay={0.12} className="text-rust italic">
            {restLines.join(" ")}
          </Rise>
        </h2>
      </div>

      <Link
        href="/contact/"
        className="mt-6 flex h-12 w-56 items-center justify-between rounded-full bg-rust px-6 text-sm text-white transition-colors hover:bg-ink lg:absolute lg:top-[15.4vw] lg:left-[9vw] lg:mt-0 lg:h-[3.6vw] lg:w-[17.7vw] lg:px-[2.2vw] lg:text-[1.11vw]"
      >
        {content.cta}
        <ArrowUpRight
          aria-hidden="true"
          className="size-4 lg:size-[1.2vw]"
          strokeWidth={2}
        />
      </Link>

      {/* Divider between the heading and the sketch. */}
      <div
        aria-hidden="true"
        className="hidden border-l border-ink/15 lg:absolute lg:top-[2vw] lg:left-[36.9vw] lg:block lg:h-[17.6vw]"
      />

      {/* The line animation. On phones it is a short band between the button and the columns. */}
      <div className="mt-6 h-20 w-full lg:absolute lg:top-[2.9vw] lg:left-[46vw] lg:mt-0 lg:h-[14.9vw] lg:w-[39.2vw]">
        <LineSketch />
      </div>

      {/* Divider lines, desktop only. */}
      <div
        aria-hidden="true"
        className="hidden border-l border-ink/15 lg:absolute lg:top-[24.3vw] lg:left-[34.4vw] lg:block lg:h-[14.45vw]"
      />
      <div
        aria-hidden="true"
        className="hidden border-l border-ink/15 lg:absolute lg:top-[24.3vw] lg:left-[61.2vw] lg:block lg:h-[14.45vw]"
      />

      {/* Phones: the three columns sit in a 2-column grid (Get in touch spans both). Desktop: lg:contents removes this
          wrapper, so each column is positioned on the page as before. */}
      <div className="mt-8 grid grid-cols-2 gap-x-6 gap-y-7 lg:contents">
        <FooterColumn title="Explore" className="lg:left-[12.6vw]" gap="lg:gap-[1.67vw]">
          {explore.map((item) => (
            <Link key={item.label} href={item.href} className="leading-none hover:text-terracotta">
              {item.label}
            </Link>
          ))}
        </FooterColumn>

        <FooterColumn title="Connect" className="lg:left-[43.75vw]" gap="lg:gap-[2vw]">
          {social.map((item) => (
            <span key={item} className="flex items-center gap-3 leading-none lg:gap-[1vw]">
              <span aria-hidden="true" className="size-4 shrink-0 lg:size-[1.15vw] [&>svg]:size-full">
                {socialIcons[item]}
              </span>
              {item}
            </span>
          ))}
        </FooterColumn>

        <FooterColumn title="Get in touch" className="col-span-2 lg:left-[65.7vw]" gap="lg:gap-[1.8vw]">
          <ContactLine icon={<Mail />}>
            <a href={`mailto:${settings.studioEmail}`} className="hover:text-terracotta">
              {settings.studioEmail}
            </a>
          </ContactLine>
          <ContactLine icon={<Phone />}>{settings.studioPhone}</ContactLine>
          <ContactLine icon={<MapPin />}>
            <span className="block text-sm leading-[1.5] whitespace-pre-line lg:w-[16vw] lg:max-w-none lg:text-[1.11vw]">
              {settings.studioAddress}
            </span>
          </ContactLine>
        </FooterColumn>
      </div>

      {/* Bottom line, copyright and legal links: 146px in from both edges. */}
      <div className="mt-8 flex flex-col gap-3 border-t border-ink/15 pt-5 text-[0.65rem] tracking-[0.2em] text-[#5b5550] uppercase sm:flex-row sm:justify-between lg:absolute lg:inset-x-[10.1vw] lg:top-[38.7vw] lg:mt-0 lg:pt-[2.3vw] lg:text-[0.83vw]">
        <span>{content.copyright}</span>
        <span>
          Privacy Policy{" "}
          <span className="mx-2 text-ink/30 lg:mx-[0.8vw]">/</span> Terms
        </span>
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
      className={`flex flex-col gap-3 text-base lg:absolute lg:top-[24.3vw] lg:text-[1.25vw] ${gap} ${className}`}
    >
      <h3 className="mb-1 text-xs leading-none tracking-[0.2em] text-terracotta uppercase lg:mb-[0.1vw] lg:text-[0.83vw]">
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
    <span className="flex items-start gap-3 leading-none lg:gap-[1vw]">
      <span
        aria-hidden="true"
        className="size-4 shrink-0 text-terracotta lg:size-[1.15vw] [&>svg]:size-full [&>svg]:stroke-[1.6]"
      >
        {icon}
      </span>
      {children}
    </span>
  );
}