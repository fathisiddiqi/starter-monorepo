---
name: starter-ui-audit
description: How to audit and fix what a screen of the web apps (apps/web and apps/web-admin, Next.js + Tailwind + shadcn) looks like in a real browser — at phone and desktop width. Use when asked to audit, check, or polish the UI of a page or flow; when a screen "looks off", is not responsive, scrolls sideways, has cards or rows of unequal size, misaligned or cramped controls, or inconsistent spacing; and after any change to layout or styling, before calling it done. Specs run in jsdom, which applies no CSS, so none of this is caught by tests.
---

# starter UI audit

A screen is audited by measuring it in the browser, not by reading its classes. Class names say what was intended; only the rendered boxes say what the user sees. Every finding in a report must come from a measurement or a screenshot, and every fix must be measured again afterwards.

The conventions the UI must follow (shadcn only, semantic tokens, mobile-first) are in the `starter-code-style` skill, "Styling" and "Component conventions" in its frontend reference. This skill is about checking the result.

## Before you start

- The app must already be running at `http://localhost:9000` (`apps/web`; `apps/web-admin` is `:9001`, the API `:8787`). Do not start, restart, or stop the dev server yourself if it is not yours; if nothing answers, say so and stop.
- Use the browser tools (`mcp__claude-in-chrome__*`). Work in your own tab and close it when you are done.
- You need a logged-in session when the pages are behind auth. If the page redirects to login, stop and ask; never type a password.
- Know the scope: which pages or flow, and whether you are asked to report only or to fix as well. Without an instruction to fix, report only.

## How to measure

The browser window cannot be made narrower than about 600px, so phone widths are measured in a same-origin iframe of the exact width. Paste [scripts/measure.js](scripts/measure.js) into `javascript_tool` on any page of the app, then call it:

```js
await auditPage("/app/notes", [360, 375, 768, 1280]);
```

It loads the path at each width and returns, per width: whether the document scrolls sideways and which elements stick out, groups of sibling cards or rows whose sizes differ, interactive controls smaller than 44px on a phone, text that is clipped, and images that failed to load. Read the script before relying on it; extend the call (for example, click something inside the iframe first) when the state you need is behind an interaction.

Rules for measuring:

- Always check **360, 375, 768, and 1280** wide. Add 320 and 1440 when the layout has many columns.
- A hot reload in the middle of a run kills the script ("Inspected target navigated"). Run it again; keep waits short.
- Check every state of the screen that exists: empty, loading where it lingers, error, long text, many rows, open dialogs, each tab.
- Take a screenshot at desktop width for anything about visual balance that numbers do not show (alignment, hierarchy, weight). Screenshots are evidence; attach the ones that show a finding.
- Remove your probe iframes when done (the script does).

## What to look for

In order of how much it hurts the user:

1. **Broken on a phone.** Sideways scroll at any width from 360px. A control that exists on desktop but not on a phone. Content hidden behind fixed navigation or cut off by a dialog taller than the screen.
2. **Things that should match but do not.** Sibling cards, tiles, list rows, or buttons in one group with different heights or widths; columns whose headings do not line up with their cells; the same component with different padding, radius, or font size on two screens. Siblings in a grid share one size: stretch them (`h-full` on the card, `auto-rows-fr` on the grid) rather than fixing a pixel height that long text will break.
3. **Hard to use.** Tap targets under 44px high on a phone (`h-11`), controls closer than 8px, a field without a visible label, placeholder text used as the only label, text under 12px, low contrast (`text-muted-foreground` on a tinted background).
4. **Clipped or overflowing content.** Truncated text with no way to read it, a number that wraps mid-value, an image that fails to load without a fallback, a long name that pushes a row wider.
5. **Inconsistent structure.** A page title repeated in the top bar and the content, two different ways to navigate back, spacing that does not follow the scale used by neighbouring screens.
6. **Convention breaks you can see.** Non-shadcn controls, hex colours or raw palette classes, English text on screen, missing loading/empty/error state.

Do not report taste. A finding needs a rule from the list above or from `starter-code-style`, and a measurement.

## Fixing

Only when asked to fix. Then:

- Fix the cause in the component, mobile-first: base classes for the phone, `sm:` / `lg:` on top. Never hide a control to make a row fit.
- Change only what the finding needs. No redesigns, no drive-by refactors, no edits to `components/ui/*` to suit one screen.
- After each fix, measure the same page at all four widths again, and the other screens that use the component you touched.
- Update or add the spec for any changed markup or behaviour (`starter-testing`), then run from the app: `pnpm run lint:fix`, `pnpm run type-check`, `pnpm exec vitest run`.
- Never commit, build, deploy, or run migrations.

## Report

Lead with one sentence: how many findings, how many fixed, how many left. Then a table, most severe first:

| # | Severity | Screen and width | What is wrong (measured) | Fix | Status |
| --- | --- | --- | --- | --- | --- |

- Severity: `broken` (cannot use or cannot see something), `mismatch` (inconsistent sizes or alignment), `polish` (minor).
- "What is wrong" carries the numbers: "cards 72px and 92px tall at 375px", "form 385px wide in a 375px screen".
- Status: `fixed and re-measured`, `fixed, not re-measured` (say why), `reported only`, or `needs a decision` (say which).

End with what you did not check (pages, states, widths) and why, and the real output of the checks you ran. If you found nothing, say so and list what you measured.
