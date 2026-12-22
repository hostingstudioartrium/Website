import { z } from "zod";

/*
 * Section definitions: every editable block on every page.
 *
 * Each section lists its fields. The admin builds its form from these definitions, the API
 * validates saved content against them, and the website renders them. Defaults are the copy
 * the site ships with, so a section that was never edited still renders correctly.
 *
 * To add a field: add it here. To add a section: add it here and render it on the page.
 */

export const pageIds = ["global", "home", "what-we-create", "how-we-create", "work", "contact"] as const;
export type PageId = (typeof pageIds)[number];

export const imageExtensions = ["jpg", "png", "webp", "gif"] as const;
export const videoExtensions = ["mp4", "webm"] as const;
export const modelExtensions = ["glb"] as const;

const imageKeyPattern = new RegExp(`^[0-9a-f-]{36}\\.(${imageExtensions.join("|")})$`);
const videoKeyPattern = new RegExp(`^[0-9a-f-]{36}\\.(${videoExtensions.join("|")})$`);
const modelKeyPattern = new RegExp(`^[0-9a-f-]{36}\\.(${modelExtensions.join("|")})$`);

export type TextField = { kind: "text" | "textarea"; label: string; default: string; max: number };
export type MediaField = { kind: "image" | "video" | "model"; label: string; default: string | null };
export type ScalarField = TextField | MediaField;
export type ListField<F extends Record<string, ScalarField>> = {
  kind: "list";
  label: string;
  itemLabel: string;
  maxItems: number;
  fields: F;
  default: ItemValue<F>[];
};
export type Field = ScalarField | ListField<Record<string, ScalarField>>;

type ScalarValue<F> = F extends { kind: "image" | "video" | "model" } ? string | null : string;
export type ItemValue<F extends Record<string, ScalarField>> = { [K in keyof F]: ScalarValue<F[K]> };
export type SectionValue<D extends Record<string, Field>> = {
  [K in keyof D]: D[K] extends { kind: "list"; fields: infer I extends Record<string, ScalarField> }
    ? ItemValue<I>[]
    : D[K] extends { kind: "image" | "video" | "model" }
      ? string | null
      : string;
};

// ---- Field builders ---------------------------------------------------------------------------

export function text(label: string, value: string, max = 200): TextField {
  return { kind: "text", label, default: value, max };
}

export function textarea(label: string, value: string, max = 1000): TextField {
  return { kind: "textarea", label, default: value, max };
}

export function image(label: string, value: string | null = null): MediaField {
  return { kind: "image", label, default: value };
}

export function video(label: string, value: string | null = null): MediaField {
  return { kind: "video", label, default: value };
}

export function model(label: string, value: string | null = null): MediaField {
  return { kind: "model", label, default: value };
}

export function list<F extends Record<string, ScalarField>>(
  label: string,
  itemLabel: string,
  fields: F,
  items: ItemValue<F>[],
  maxItems = 12,
): ListField<F> {
  return { kind: "list", label, itemLabel, maxItems, fields, default: items };
}

// ---- Section definitions ----------------------------------------------------------------------

function defineSection<F extends Record<string, Field>>(page: PageId, label: string, fields: F) {
  return { page, label, fields };
}

const clientNames = Array.from({ length: 7 }, (_, index) => ({
  name: `Client ${String(index + 1).padStart(2, "0")}`,
  logo: null as string | null,
}));

// The gallery's first photos. They ship with the code (apps/website/public/gallery-photos, named by these keys), and the
// API serves them like uploaded ones, so the admin shows them and they can be replaced or removed.
const starterGallery = [
  { name: "World Food Programme", image: "8a0d4318-33c9-40dc-98d0-f08ca5c741b9.webp", phoneImage: "6b25bc24-93c5-42ce-9911-8b243ef8bdf8.webp" },
  { name: "Punjab, Bharat Tex 2026", image: "e261dd52-c215-40b1-9cc3-309c0432be90.webp", phoneImage: "94839329-cd4d-4226-8b16-b396f2cc9f3c.webp" },
  { name: "Himachal Pradesh", image: "5cfd1303-76af-402d-9f82-6488589bda15.webp", phoneImage: "80ebee4b-7602-4304-b23e-73b532dd3bfc.webp" },
  { name: "Ladakh", image: "ef1cfd77-449a-4605-891e-cc99ab86666c.webp", phoneImage: "868b582d-9fa3-471c-9175-91054c7454f9.webp" },
  { name: "Viksit Punjab", image: "a5da2e81-a904-4670-b1e1-83dc61988ce7.webp", phoneImage: "4c2a47f5-c2a2-42d4-a308-d26ead3e201b.webp" },
  { name: "Rajasthan", image: "550a5743-b24b-408b-9fa0-ddc66acda56a.webp", phoneImage: "dd9991c6-e97a-466a-9b6f-5551fabd4af8.webp" },
  { name: "Restofair India", image: "241af132-f36a-4cf1-940b-a1c84d37c9ce.webp", phoneImage: "b18e352d-5a4b-4fa0-aef9-3d8e6876ed53.webp" },
];

/** The first photo behind the home page's statistics; it ships with the code in the same way. */
const starterStatsPhoto = "89851444-f9aa-4899-b068-594fd2292db6.webp";

/** Photo keys that ship with the code instead of being uploaded. */
export const starterPhotoKeys: ReadonlySet<string> = new Set([
  ...starterGallery.flatMap((item) => [item.image, item.phoneImage]),
  starterStatsPhoto,
]);

export const sectionDefinitions = {
  // Global, shown in the footer on every page
    "global.header": defineSection("global", "Header", {
        logo: image("Logo (transparent PNG; the built-in ARTRIUM logo is used when empty)"),
    cardLogo: image("Logo on the back of opened photos (transparent PNG; the word ARTRIUM is shown when empty)"),
    nav: list(
      "Menu links",
      "Link",
      {
        label: text("Label", "", 40),
        href: text("Link (for example /work/)", "/", 120),
      },
      [
        { label: "The Studio", href: "/" },
        { label: "What We Create", href: "/what-we-create/" },
        { label: "How We Create", href: "/how-we-create/" },
        { label: "Our Work", href: "/work/" },
      ],
      6,
    ),
    ctaText: text("Button text", "Let's Talk", 30),
    ctaLink: text("Button link", "/contact/", 120),
  }),
  "global.footer": defineSection("global", "Footer", {
    heading: textarea("Heading", "Let's create\nwhat's next.", 120),
    cta: text("Button text", "Start a conversation", 60),
    instagram: text("Instagram link (empty: the name is shown without a link)", "", 200),
    linkedin: text("LinkedIn link (empty: the name is shown without a link)", "", 200),
    youtube: text("YouTube link (empty: the name is shown without a link)", "", 200),
    copyright: text("Copyright line", "© 2026 ARTRIUM Studio. All rights reserved.", 120),
    animationVideo: video("Animation: video (MP4 or WebM, wide, 16:9 or wider; plays without sound and repeats). A transparent WebM must be under 10 MB"),
    animationVideoSafari: video("Animation: MP4 for iPhone and Safari (only needed with a transparent WebM, which they cannot show; use the footer's colour as its background)"),
    animationImage: image("Animation: GIF or image (used when there is no video; when both are empty, the line drawing is shown)"),
  }),

  // Home (/)

  // Home (/)
  "home.hero": defineSection("home", "Hero", {
       headline: textarea("Headline (press Enter for a new line)", "Where imagination\nfinds its form", 120),
    subline: text("Subline", "Spaces shaped with purpose. Experiences created with imagination.", 200),
    backgroundImage: image("Background image"),
    backgroundVideo: video("Background video (plays instead of the image when set)"),
    clients: list("Client logos (only clients with a logo are shown; names are shown while no logo is uploaded at all)", "Client", { name: text("Name", "Client", 60), logo: image("Logo image (transparent PNG; shown on a white strip, so dark and coloured logos work best)") }, clientNames, 12),
  }),
  "home.trio": defineSection("home", "Featured Images (scrolling)", {
    images: list("Images", "Image", { image: image("Image") }, [{ image: null }, { image: null }, { image: null }], 12),
  }),
  "home.vision": defineSection("home", "Our Vision", {
    eyebrow: text("Eyebrow", "Our Vision", 60),
    title: textarea("Title", "Spaces that\nspeak beyond\ndesign.", 120),
    body: textarea(
      "Body",
      "At ARTRIUM, we believe every space has a story to tell. From large-scale exhibitions to thoughtfully crafted brand environments, we bring together creativity, detail and design to create spaces that connect people, culture and ideas. Our approach is rooted in imagination, guided by purpose and brought to life through thoughtful execution.",
      800,
    ),
  }),
  "home.approach": defineSection("home", "Our Approach", {
    title: text("Title", "Our Approach", 60),
    tagline: text("Tagline", "Discover, Imagine, Design, Deliver", 120),
    backgroundImage: image("Background image"),
    backgroundVideo: video("Background video (plays instead of the image when set)"),
  }),
  "home.experience": defineSection("home", "A Different Way to Experience Space", {
    heading: textarea("Heading", "A different\nway to\nexperience space", 120),
    pill: text("Highlight", "Beyond structures, beyond expectations.", 100),
    body: textarea(
      "Body",
      "Every space begins with an idea. We turn that idea into an environment where design, culture and creativity come together. From immersive exhibitions to distinctive brand environments, we create spaces that invite people to explore, connect and experience.",
      600,
    ),
    images: list("Stacked images (each drops in on scroll, with its own text)", "Image", { image: image("Image"), title: text("Title", "Title", 80), caption: textarea("Caption", "A short line about this image.", 240), details: textarea("Details", "More about this image.", 600) }, [{ image: null, title: "Garden Light", caption: "Painted landscapes that turn a wall into a window.", details: "Layered brushwork and soft daylight let each piece feel like a view out of the room. Placed on a long wall, the series sets a calm, unhurried pace for the space." }, { image: null, title: "Golden Hour", caption: "Warm tones that guide the eye from one room to the next.", details: "Amber light runs through the series and draws visitors forward. The palette works well as a sequence of rooms, each one warmer than the last." }, { image: null, title: "Open Sky", caption: "Vast skies that make a space feel larger than it is.", details: "Wide clouds and open horizons stretch the eye and open up a smaller room. It suits lobbies and corridors where depth matters more than detail." }, { image: null, title: "Quiet Forest", caption: "Layered greens that soften the edges of a gallery.", details: "Dense foliage and shaded paths add texture without clutter. The softer greens balance hard architectural lines and make a gallery feel more lived in." }], 6),
  }),
  "home.behindScenes": defineSection("home", "Behind the Scenes", {
    heading: text("Heading", "We're crafting something worth experiencing.", 120),
    label: text("Label", "Behind the scenes", 60),
    photos: list(
      "Photos",
      "Photo",
      { label: text("Caption", "Workshop craft", 60), image: image("Image") },
      [
        { label: "Workshop craft", image: null },
        { label: "Hand carving", image: null },
        { label: "Set construction", image: null },
        { label: "Installation", image: null },
      ],
      8,
    ),
  }),
  "home.stats": defineSection("home", "Collaborative Horizon", {
    eyebrow: text("Eyebrow", "[ Collaborative horizon ]", 60),
    heading: textarea("Heading", "Good thinking\ncreates tactile impact.", 120),
    body: textarea(
      "Body",
      "Whether shaping an architectural residence, conceiving a bespoke spatial monograph, or curating a private collection, our partners engage in direct, tactile dialogues from inception to realization.",
      500,
    ),
    backgroundImage: image("Background photo (wide, 2400 px or more; it is darkened so the text stays readable; empty: white background)", starterStatsPhoto),
    stats: list(
      "Statistics (one square each, up to 4)",
      "Statistic",
      { value: text("Value (the number counts up; +, % and M stay)", "250+", 12), label: text("Label", "Projects delivered", 70) },
      [
        { value: "7+", label: "Years of creative excellence" },
        { value: "250+", label: "Projects delivered successfully" },
        { value: "4M", label: "SQM exhibition and interior spaces designed & executed" },
        { value: "10+", label: "Countries with active project presence" },
      ],
      4,
    ),
  }),

  // What we create (/what-we-create/)
  "wcw.hero": defineSection("what-we-create", "Hero", {
    heading: textarea("Heading", "We don't just\ncreate spaces.\nWe create\nexperiences.", 120),
    body: textarea(
      "Body",
      "We bring ideas to life through thoughtful design, spatial storytelling and environments that connect people with places.",
      300,
    ),
    images: list("Images (stacked on the right; each one leaves the stack as you scroll)", "Image", { image: image("Image"), title: text("Image description (for screen readers)", "Heading", 80), text: textarea("Notes (not shown on the page)", "A short line about this image.", 300) }, [{ image: null, title: "Random heading 1", text: "Random text for image 1, to be replaced." }, { image: null, title: "Random heading 2", text: "Random text for image 2, to be replaced." }, { image: null, title: "Random heading 3", text: "Random text for image 3, to be replaced." }, { image: null, title: "Random heading 4", text: "Random text for image 4, to be replaced." }], 8),
  }),
  "wcw.story": defineSection("what-we-create", "Our Story", {
    heading: text("Heading", "Our Story", 60),
    subheading: text("Subheading", "More than spaces. A way of seeing.", 120),
    body: textarea(
      "Body",
      "At ARTRIUM, we see every environment as an opportunity to tell a story. Our work brings together creative vision, thoughtful design and spatial expression to transform ideas into meaningful experiences. We bring imagination, architecture and spatial storytelling together to create environments that connect people, culture and experiences.",
      700,
    ),
    cards: list(
      "Cards",
      "Card",
      { title: text("Title", "Imagine", 40), caption: text("Caption", "Ideas begin with possibility.", 120), image: image("Image") },
      [
        { title: "Imagine", caption: "Ideas begin with possibility.", image: null },
        { title: "Create", caption: "Concepts take their form.", image: null },
        { title: "Experience", caption: "Spaces become memories.", image: null },
      ],
      3,
    ),
  }),
  "wcw.ideas": defineSection("what-we-create", "Ideas Become Places", {
    rows: list(
      "Rows",
      "Row",
      { title: text("Title", "Ideas become places", 80), body: textarea("Body", "Places become memories. At ARTRIUM Studio, we believe that every space has the power to tell a story.", 600), image: image("Image"), video: video("Video (plays when hovered)") },
      [
        { title: "Ideas become places", body: "Places become memories. At ARTRIUM Studio, we believe that every space has the power to tell a story. We bring together creativity, architecture and thoughtful design to shape environments that inspire interaction and leave a lasting impression. From cultural pavilions and exhibition spaces to distinctive brand environments, we transform concepts into meaningful spatial experiences.", image: null, video: null },
        { title: "Ideas become places", body: "Places become memories. At ARTRIUM Studio, we believe that every space has the power to tell a story. We bring together creativity, architecture and thoughtful design to shape environments that inspire interaction and leave a lasting impression.", image: null, video: null },
      ],
      4,
    ),
  }),
  "wcw.journey": defineSection("what-we-create", "Studio Journey", {
    heading: text("Heading", "Artrium Studio — Our Journey", 100),
    milestones: list(
      "Milestones",
      "Milestone",
      {
        year: text("Year", "2018", 10),
        number: text("Number", "01", 4),
        title: text("Title (the last word goes on its own line)", "The First Idea", 60),
        body: textarea("Description", "A vision to shape spaces differently.", 200),
        image: image("Image"),
        tag: text("Label on the image", "Travertine inception", 40),
        kicker: text("Line beside the number (shown on the selected card)", "Origin", 40),
      },
      [
        { year: "2018", number: "01", title: "The First Idea", body: "A vision to shape spaces differently.", image: null, tag: "Travertine inception", kicker: "Origin" },
        { year: "2020", number: "02", title: "Beyond Design", body: "Moving from concepts to experiences.", image: null, tag: "Material research", kicker: "Haptic experiments" },
        { year: "2022", number: "03", title: "Creating Impact", body: "Bringing culture and creativity into spaces.", image: null, tag: "Spatial breakthrough", kicker: "Volumetric impact" },
        { year: "2024", number: "04", title: "New Dimensions", body: "Exploring immersive environments and spatial storytelling.", image: null, tag: "Kinetic photons", kicker: "Immersive light" },
        { year: "2026", number: "05", title: "The Next Chapter", body: "Imagining what spaces can become.", image: null, tag: "Speculative form", kicker: "What comes next" },
      ],
      6,
    ),
  }),
  "wcw.testimonials": defineSection("what-we-create", "Testimonials", {
    heading: text("Heading", "Testimonials", 60),
    featureImage: image("Feature image"),
    items: list(
      "Testimonials",
      "Testimonial",
      { title: text("Title", "Places become memories.", 80), quote: textarea("Quote", "Client testimonial placeholder.", 400), image: image("Image") },
      [
        { title: "A room that felt right", quote: "They listened closely and turned our rough sketches into a space our guests still talk about.", image: null },
        { title: "Careful with every detail", quote: "From the lighting to the timber joints, nothing was left to chance. The result feels calm and considered.", image: null },
        { title: "Beyond our expectations", quote: "The exhibition moved visitors exactly as we hoped. The team stayed with us from concept to opening night.", image: null },
      ],
      8,
    ),
  }),
  "wcw.selectedWorks": defineSection("what-we-create", "Selected Works", {
    heading: textarea("Heading", "We don't just\ncreate spaces.\nWe create\nexperiences.", 120),
    caption: text("Caption", "A collection of our selected works", 120),
    feature: image("Centre image (large, in the middle)"),
    images: list("Scrolling images (two visible at a time, loops top to bottom)", "Image", { image: image("Image") }, [{ image: null }, { image: null }, { image: null }, { image: null }], 12),
  }),

  // How we create (/how-we-create/)
  "hwc.hero": defineSection("how-we-create", "Hero", {
    heading: text("Heading", "Our Gallery", 60),
    caption: text("Caption", "A collection of our selected works", 120),
    tagline: text("Tagline", "More than a look", 60),
    themes: list("Themes", "Theme", { label: text("Label", "Spaces", 30) }, [
      { label: "Spaces" },
      { label: "Places" },
      { label: "People" },
      { label: "Culture" },
      { label: "Experiences" },
    ], 8),
    gallery: list(
      "Gallery (the first one is shown when the page opens)",
      "Stand",
      {
        name: text("Name", "", 60),
        image: image("Photo (wide, 16:9; a stand without a photo is not shown)"),
        phoneImage: image("Phone photo (upright, 2:3; optional, change it together with the photo above; when empty, phones show the wide one)"),
      },
      starterGallery,
      12,
    ),
    strip: list("Strip images", "Image", { label: text("Label", "Image", 60), image: image("Image") }, [
      { label: "Pavilion arches", image: null },
      { label: "Carved lattice", image: null },
      { label: "Exhibition hall", image: null },
      { label: "Curved interior", image: null },
      { label: "Brand space", image: null },
    ], 6),
  }),
  "hwc.gallery": defineSection("how-we-create", "Gallery", {
    heading: text("Heading", "Spaces that leave an impression.", 120),
    intro: textarea(
      "Introduction",
      "Every space begins with an idea. We shape that idea into environments that invite discovery, inspire connection and turn moments into lasting experiences. From immersive exhibition pavilions to thoughtfully crafted brand environments, explore a selection of spaces brought to life through design, detail and imagination.",
      600,
    ),
    projects: list(
      "Projects",
      "Project",
      { title: text("Title", "The Logic of Space", 100), date: text("Date", "28 April 2026", 30), caption: textarea("Caption", "A thoughtful balance of form, light and material.", 300), image: image("Image") },
      [
        { title: "The Logic of Space", date: "28 April 2026", caption: "A thoughtful balance of form, light and material transforms a structure into an experience.", image: null },
        { title: "Precision Over Perfection", date: "29 March 2026", caption: "Every curve, surface and detail comes together to create spaces with purpose.", image: null },
        { title: "Precision Over Perfection", date: "29 March 2026", caption: "Every curve, surface and detail comes together to create spaces with purpose.", image: null },
        { title: "Precision Over Perfection", date: "29 March 2026", caption: "Every curve, surface and detail comes together to create spaces with purpose.", image: null },
        { title: "Precision Over Perfection", date: "29 March 2026", caption: "Every curve, surface and detail comes together to create spaces with purpose.", image: null },
        { title: "Precision Over Perfection", date: "29 March 2026", caption: "Every curve, surface and detail comes together to create spaces with purpose.", image: null },
      ],
      12,
    ),
  }),
  "hwc.collage": defineSection("how-we-create", "Closing Collage", {
    artImage: image("ART sculpture image (bottom left)"),
    images: list("Collage images", "Image", { image: image("Image") }, [
      { image: null }, { image: null }, { image: null }, { image: null },
    ], 4),
  }),

  
      "work.hero": defineSection("work", "Hero", {
    headline: text("Headline", "Let's create it together", 100),
    image: image("Hero image (one picture: one half in colour, the other black and white; a click swaps them)"),
    statement: textarea("Statement", "We don't just create spaces. We create experiences.", 200),
    subline: text("Subline", "All projects: cultural pavilions, exhibition architecture, brand environments, immersive installations", 220),
  }),
    "work.arch": defineSection("work", "Featured Arch", {
    heading: text("Heading", "Where culture finds a new expression", 120),
    body: textarea(
      "Body",
      "A contemporary interpretation of cultural identity, brought to life through sculptural forms, intricate patterns and immersive spaces.",
      400,
    ),
        logo: image("Centre logo (optional; the ARTRIUM wordmark is shown when empty)"),
    // Cards on the turning wheel (14 to start, up to 28: each card added makes the wheel denser, with no picture
    // repeated). Title and description replace the heading while a card is popped out.
    cards: list(
      "Cards",
      "Card",
      {
        image: image("Image"),
        title: text("Title (shown on hover)", "", 80),
        description: textarea("Description (shown on hover)", "", 300),
      },
      Array.from({ length: 14 }, () => ({ image: null, title: "", description: "" })),
      28,
    ),
  }),
  "work.statement": defineSection("work", "Statement Band", {
    title: textarea("Title", "Every detail has a purpose. Every space tells a story.", 160),
    subtitle: text("Subtitle", "The next story starts with an idea.", 200),
  }),

  // Contact (/contact/). Email, phone and address come from the Settings collection.
  "contact.banner": defineSection("contact", "Banner", {
    heading: textarea("Heading", "The most memorable experiences\nbegin beyond the ordinary.", 160),
    note: text("Note", "We'd love to hear about your ideas, creative vision and collaboration opportunities.", 200),
  }),
  "contact.form": defineSection("contact", "Form", {
    eyebrow: text("Eyebrow", "Get in touch", 60),
    heading: text("Heading", "Connect with us!", 80),
    image: image("Side image"),
  }),
  "contact.cards": defineSection("contact", "Contact Cards", {
    cards: list("Cards", "Card", { kicker: text("Label", "Direct correspondence", 60), title: text("Title", "Email us", 40), body: textarea("Description", "For general enquiries, partnerships, monograph inquiries and commercial projects.", 200) }, [
      { kicker: "Direct correspondence", title: "Email us", body: "For general enquiries, partnerships, monograph inquiries and commercial projects." },
      { kicker: "Direct studio line", title: "Call us", body: "Mon to Fri, 10:00 to 18:00, for urgent project discussions." },
      { kicker: "Experience", title: "Our location", body: "Visits are by appointment only." },
      { kicker: "Social & portfolio", title: "Follow us", body: "Our latest projects, process and studio updates." },
    ], 4),
  }),
  "contact.visit": defineSection("contact", "Studio Visit", {
  heading: text("Heading", "Experience our studio", 80),
  body: textarea("Body", "Our studio is an open dialogue between historic proportions and contemporary architectural experimentation. Clients and collaborators are welcome by appointment.", 400),
  hours: text("Visiting hours", "By appointment, Mon to Fri, 09:30 to 18:00", 120),
  // Paste a Google Maps link (Share → Copy link). The website shows that place on the map.
  // Empty = the studio address from Settings.
  mapLink: text("Google Maps link", "", 500),
  mapZoom: text("Map zoom (1 = world, 15 = streets, 18 = buildings)", "16", 2),
}),
  "contact.statement": defineSection("contact", "Statement Band", {
    title: textarea("Title", "Every detail has a purpose. Every space tells a story.", 160),
    subtitle: text("Subtitle", "Our studio is an open dialogue between historic Georgian proportions and contemporary architectural experimentation.", 240),
  }),
} as const;

export type SectionKey = keyof typeof sectionDefinitions;
export type SectionDefinition = (typeof sectionDefinitions)[SectionKey];
export type SectionData<K extends SectionKey> = SectionValue<(typeof sectionDefinitions)[K]["fields"]>;

export function sectionKeysForPage(page: PageId): SectionKey[] {
  return (Object.keys(sectionDefinitions) as SectionKey[]).filter((key) => sectionDefinitions[key].page === page);
}

export function isSectionKey(value: string): value is SectionKey {
  return Object.prototype.hasOwnProperty.call(sectionDefinitions, value);
}

/** Default data for a section, built from each field's default value. */
export function defaultSectionData(key: SectionKey): Record<string, unknown> {
  const fields: Record<string, Field> = sectionDefinitions[key].fields;
  return Object.fromEntries(Object.entries(fields).map(([name, field]) => [name, field.default]));
}

function scalarSchema(field: ScalarField): z.ZodType {
  if (field.kind === "text") return z.string().trim().max(field.max);
  if (field.kind === "textarea") return z.string().trim().max(field.max);
  if (field.kind === "image") return z.string().regex(imageKeyPattern).nullable();
  if (field.kind === "model") return z.string().regex(modelKeyPattern).nullable();
  return z.string().regex(videoKeyPattern).nullable();
}

/** Zod schema that validates saved data for one section. */
export function sectionSchema(key: SectionKey): z.ZodType<Record<string, unknown>> {
  const fields: Record<string, Field> = sectionDefinitions[key].fields;
  const shape: Record<string, z.ZodType> = {};
  for (const [name, field] of Object.entries(fields)) {
    if (field.kind === "list") {
      const itemShape: Record<string, z.ZodType> = {};
      for (const [itemName, itemField] of Object.entries(field.fields)) {
        itemShape[itemName] = scalarSchema(itemField);
      }
      shape[name] = z.array(z.object(itemShape)).max(field.maxItems);
    } else {
      shape[name] = scalarSchema(field);
    }
  }
  return z.object(shape);
}

export const sectionPageResponseSchema = z.object({
  page: z.enum(pageIds),
  sections: z.record(z.string(), z.record(z.string(), z.unknown())),
});
export type SectionPageResponse = z.infer<typeof sectionPageResponseSchema>;

export const sectionWriteSchema = z.object({
  data: z.unknown(),
});

export const pageInfo: Record<PageId, { label: string; path: string }> = {
  global: { label: "Global (header & footer)", path: "/" },
  home: { label: "Home", path: "/" },
  "what-we-create": { label: "What We Create", path: "/what-we-create/" },
  "how-we-create": { label: "How We Create", path: "/how-we-create/" },
  work: { label: "Our Work", path: "/work/" },
  contact: { label: "Contact", path: "/contact/" },
};

export const adminSectionSchema = z.object({
  key: z.string(),
  page: z.enum(pageIds),
  label: z.string(),
  data: z.record(z.string(), z.unknown()),
});
export type AdminSection = z.infer<typeof adminSectionSchema>;

export const adminSectionsResponseSchema = z.object({
  sections: z.array(adminSectionSchema),
});

export function isPageId(value: string | undefined): value is PageId {
  return value !== undefined && (pageIds as readonly string[]).includes(value);
}











