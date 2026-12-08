# Efficient Coding Guide - ARTRIUM

How to write, change and check code in this repo so it stays fast to work
in and easy to learn from. Read [PROJECT-STRUCTURE.txt](PROJECT-STRUCTURE.txt)
first for where things live.

## 1. Before you change anything

- Find the file that already does the job: search by the visible text or
  the CMS key (for example `wcw.journey`) before creating a new file.
- Read the whole component you are changing. Animations and layout are
  often tied to several lines that look unrelated.
- Check the CLAUDE.md rules. Do not weaken TypeScript `strict`, do not add
  `any`, and do not deploy.

## 2. Change in small steps

- One change per request. Build and check it before the next one.
- Change only what was asked. If you see a problem nearby, mention it and
  leave it for a separate step.
- Keep working animations intact. Read the current motion code and change
  only the classes or props you need.

## 3. The check loop (run after every change)

From the repo root:

```powershell
pnpm typecheck      # strict TypeScript across all packages (fast)
pnpm build          # website static export, admin, API dry run
```

For a visual change, also open the page in the browser and check it at the
viewport the design uses. A passing build does not prove that it looks right.

## 4. Write code that is easy to change

### Put data in one place
Describe a field once in `packages/shared/src/schemas/sections.ts`, with its
default. The admin form, the API check and the website types all follow from
that one definition.

### Keep components small and pure
A section component receives its content as props and renders it. It does not
fetch data or know about the API. This makes it easy to test and reuse.

```tsx
// Good: content comes in, markup goes out
export function StoryCards({ content }: { content: SectionData<"wcw.story"> }) {
  return <section>{content.heading}</section>;
}
```

### Use one helper for repeated class names
`cn()` in `lib/utils.ts` merges Tailwind classes and removes conflicts. Use it
when a class depends on state:

```tsx
className={cn("rounded-xl p-4", isActive ? "bg-terracotta" : "bg-white/70")}
```

### Prefer CSS for hover and simple motion
Tailwind `transition-*`, `hover:*` and `group-hover:*` run on the GPU and need no
JavaScript. Use GSAP only for scroll-linked or sequenced motion.

### Animate transforms and opacity
`transform` and `opacity` are cheap. Animating `width`, `top` or `margin`
forces layout on every frame and causes stutter.

### Respect reduced motion
Wrap GSAP motion in a check, as the existing sections do:

```ts
if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
```

### Clean up effects
Use `useGSAP` with a `scope`, so animations and ScrollTriggers are removed
when the component unmounts. Kill any tween you start yourself.

## 5. Working with the API

- Routes parse input and call a service. Services hold the rules. Only the
  `db/` folder writes SQL.
- Validate input with Zod from `packages/shared`. Invalid input returns a
  400 with a clear message through the error handler.
- Never edit an applied migration. Add a new file: `0004_describe_change.sql`.

## 6. Working with media and the CMS

- Upload files through the admin, which stores them in data/media and returns a key.
- Store the key in the CMS field, not the full URL. The website builds the URL
  with `lib/media.ts`.
- New CMS fields need a default, so old saved content still renders.

## 7. Performance habits

- Use `next/dynamic` with `ssr: false` for heavy client code such as the 3D
  viewer, so it does not slow the first page load.
- Keep large images at the size they display. Use the aspect ratio from the
  design, not a fixed pixel size.
- Clone 3D scenes before changing materials, so the cached model is not
  altered.
- Remove event listeners and timers in cleanup functions.

## 8. Commit small and clear

Use conventional commit subjects:

```
feat: add hover video to Ideas Become Places
fix: stop stack images flipping when scrolling up
chore: pin wrangler to 4.169.1
docs: add project structure guide
```

Commit the generated files (the lockfile) with the
change that produced them.

## 9. Learn from the code, step by step

When you want to learn a pattern, ask for the code in chat rather than a file
change. Read it, run it locally, then change one thing and see what happens.

A good order to learn the repo:

1. `packages/shared/src/schemas/sections.ts`: how content is described.
2. `apps/api/src/routes/content.ts` then `services/content.service.ts`: how
   content is served.
3. `apps/website/src/lib/content.ts`: how the site fetches it.
4. One section, such as `what-we-create/StoryCards.tsx`: how it renders and
   animates.
5. `apps/admin/src/routes/SectionEditPage.tsx`: how the admin edits it.

## 10. Quick checklist before you say "done"

- [ ] `pnpm typecheck` passes
- [ ] `pnpm build` passes
- [ ] The page was checked in the browser at the design width
- [ ] Existing animations still work
- [ ] No secrets in frontend code
- [ ] The change is the smallest one that does the job
