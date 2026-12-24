# Donate Good Stuff — brand and design

Decided 2026-12-20 (branding session). Tokens live in [src/styles.css](../src/styles.css); contrast is enforced by [src/lib/contrast.test.ts](../src/lib/contrast.test.ts).

## Direction

| Area     | Decision                                                                                                                                              |
| -------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| Identity | Keep the 2019 logo (green circle-arrow + lowercase wordmark) and its green. Modernize everything else.                                                |
| Feel     | **Warm and neighborly** on pages people read (home, about, search, profiles). **Crisp** on tool pages (manage, admin, account, sign-in).              |
| Type     | **Lora** (headings) + **Source Sans 3** (body). Self-hosted via `@fontsource-variable/*` — no Google Fonts requests.                                  |
| Shapes   | Soft and round: pill buttons, large rounded panels, circular icon badges (the logo's circle as motif). Tool pages use smaller corners via `.tool-ui`. |
| Imagery  | Real photos from Jen (shot list below). Until then: line icons (lucide) in circular badges on cream/green panels. No stock photos.                    |
| Mode     | Light only for launch. Colors are named tokens, so dark mode can be added later.                                                                      |

## Color tokens

| Token                | Hex       | Use                                                                   |
| -------------------- | --------- | --------------------------------------------------------------------- |
| `--background`       | `#fbf7ef` | Warm cream page                                                       |
| `--card`             | `#fffdf9` | Cards, panels, inputs                                                 |
| `--foreground`       | `#1e2a1a` | Body text (14.0:1 on cream)                                           |
| `--muted-foreground` | `#565e4f` | Secondary text                                                        |
| `--primary`          | `#2e6a10` | Deep green: buttons, links, focus (6.2:1 on cream; white on it 6.6:1) |
| `--secondary`        | `#e6efda` | Pale green panels, chips, active nav                                  |
| `--muted`            | `#f1eadc` | Warm neutral panels, footer                                           |
| `--brand`            | `#48a038` | **Logo green. Decoration only** — 3.1:1 on cream, fails text contrast |
| `--brand-light`      | `#80b828` | Logo arrow tip; decoration only                                       |
| `--amber`            | `#f2b84b` | Warm accent, sparingly: donate buttons, "Open now"                    |
| `--destructive`      | `#b42318` | Errors, destructive actions                                           |

Rules:

- Text and controls never use `--brand` or `--brand-light`.
- Amber appears at most once or twice per screen (donate, "Open now"). It is not a second primary.
- Every new text/background pair goes into `contrast.test.ts` and must pass 4.5:1.

## Components

- **Buttons** are pills (`rounded-full`); inside `.tool-ui` they use the smaller radius. Variants: `default` (deep green), `outline`, `ghost`, `secondary`, `donate` (amber), `destructive`, `link`.
- **Badges**: `soft` (pale green: pickup, mail-in, categories), `amber` ("Open now"), `outline`.
- **IconBadge / Panel / Section** in `src/components/prose.tsx` build the warm pages.
- **Logo** (`src/components/logo.tsx`): today the old site's 155×154 PNG on a white circle (`public/brand/logo-155.png`, downloaded from donategoodstuff.org 2026-12-20). Replace with an SVG from Jen; keep the white circle only if the SVG has no background.

## Layout components

Every page is built from the shared parts in `src/components/page.tsx`, `status-badge.tsx`, `form-controls.tsx` and `prose.tsx`. Do not hand-style these patterns in a page.

| Pattern                         | Component                                                          | Style                                       |
| ------------------------------- | ------------------------------------------------------------------ | ------------------------------------------- |
| Page title                      | `PageHeader` (title, description, actions, eyebrow, badge)         | Lora 3xl/4xl. Only the home hero is larger. |
| Content-page section            | `Section` (prose.tsx)                                              | Lora 2xl, optional icon badge               |
| App section / list heading      | `SectionTitle` (count, description)                                | Lora xl                                     |
| Card heading                    | shadcn `CardTitle`                                                 | Lora lg                                     |
| List item                       | `RecordCard` (title, meta, aside, body, actions)                   | Card; title Source Sans semibold            |
| Label/value rows                | `DetailList`                                                       |                                             |
| Sub-navigation                  | `SectionNav` + `Button asChild variant="ghost"` + `sectionNavItem` | Active page: pale green                     |
| Status filter                   | `FilterTabs` / `FilterTab` / `TabCount`                            | Active: deep green; others outline          |
| List search                     | `SearchBox`                                                        |                                             |
| Empty list                      | `EmptyState`                                                       | Dashed border                               |
| Status                          | `OrgStatusBadge`, `NominationStatusBadge`, `RoleBadge`             |                                             |
| How an org takes donations      | `ServiceBadges`                                                    | `soft` chips                                |
| Categories, cause areas         | `TagList`                                                          | `outline` chips                             |
| Toast + refresh after an action | `useAction()` (src/hooks)                                          |                                             |

## Forms

Every form uses the parts in `src/components/form-controls.tsx` (built on shadcn `Field`) and the `useFormSubmit()` hook. No form hand-builds a label, an error or a pending button.

| Part                      | Component                                                  |
| ------------------------- | ---------------------------------------------------------- |
| Text, long text, select   | `TextField`, `TextareaField`, `SelectField`, `StateField`  |
| Custom control            | `FieldShell` (label + control + hint/error)                |
| Checkbox, set of them     | `CheckboxField`, `CheckboxGroup` (a fieldset)              |
| Long form, in parts       | `FormSection` (titled card, 2 columns from md)             |
| Error banner              | `FormError`                                                |
| Buttons                   | `FormActions` + `SubmitButton` (disables, shows "Saving…") |
| State, validation, errors | `useFormSubmit()` (src/hooks)                              |

Rules:

1. Label above the control. Hint or error below it. An error turns the label, border and message red.
2. In a form with required fields, mark the optional ones with `optional` ("(optional)", muted). Never mark required ones.
3. Forms with a zod schema validate on the client first and show an error on each bad field, plus the "Please fix the highlighted fields." banner.
4. The error banner sits at the top of the form.
5. Submit is the first button, then Cancel (ghost). In an `AuthCard` the submit button is full width; everywhere else it is left aligned.
6. Long forms split into `FormSection` cards. Buttons go after the last card. A one-card form keeps its buttons inside the card.
7. Exceptions, on purpose: the home ZIP bar (`ZipSearch`) and the list `SearchBox` use a hidden label (`aria-label`), because they are search bars.

## Motion

Plain CSS, no animation library. One entrance on the whole site: search results fade in, staggered. Everything else appears at once. Picked from the design deck on 2026-12-21 (today's look, map first, circle frames), then cut back the same day by Jack: no text animation, no card animation except the search list.

| Where                           | What                                                                                                          | Time          |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------- | ------------- |
| Page change                     | Cross-fade (router view transition). The header never fades or moves; pages always keep room for a scrollbar. | 180 ms        |
| Search results                  | Cards fade in (opacity only), 50 ms apart, first 8 staggered. Back to a search already seen: shown at once.   | 500 ms        |
| Search submit                   | Button shows the turning circle-arrow and "Searching…" (same width); results dim while loading.               | while loading |
| Result card hover               | Border and shadow deepen; its map pin turns amber. The card does not move.                                    | 200 ms        |
| Button press                    | Presses to 97% fast, springs back (`--ease-spring`, under 1% overshoot)                                       | 80 / 400 ms   |
| Dialogs, menus, selects, toasts | shadcn defaults (tw-animate-css)                                                                              | shadcn        |

Rules:

1. Text never animates.
2. Cards do not animate, except the search results list.
3. Entrances are opacity only, `ease-out`. Never ease-in. No bounce.
4. Do not animate things people do often: admin tables, tabs, paging, typing.
5. Nothing next to an animating item may shift: a label that changes (like "Searching…") keeps the button's width.
6. Hover effects only on things you can click.
7. Reduced motion keeps the results fade (opacity only) and stops the spinner.
8. Browsers without view transitions skip them. That is fine.

Side columns (the search map, the org page's Drop-off and Contact cards) line up with the first card, not with the heading above the cards.

## Map

Search results show on a map (Leaflet), with numbered pins that match the numbered cards and an amber dot for the search point.

- **Tiles: decide before launch.** The preview uses OpenStreetMap's own tile servers, which are for light use only. Options: a free tier with a key (Stadia Maps, MapTiler) or self-hosted vector tiles (OpenFreeMap + MapLibre).
- The tiles are softened with a CSS filter so the green pins stand out.

## Home hero

Circle frames (the logo's circle) hold line icons of donated things until Jen's photos arrive (shot list below). Swap the icons for photos in `src/components/circle-frames.tsx`.

## Waiting on Jen

1. **Logo source file** (SVG or AI). The PNG blurs above ~56px.
2. **Photos.** Shot list:
   - A donor carrying a box or bag into a nonprofit's door
   - A car trunk with sorted donations (coats, toys, books)
   - A volunteer sorting donated items on a table
   - Nonprofit staff receiving a donation, smiling, facing the donor
   - A family (with kids) bringing items together — for "Little Givers"
   - A group (friends, faith group, book club) with collected items — "Super Groups"
   - Close-ups: folded coats, a stack of books, a bike, a car seat
   - Jennifer (founder), for Our Story
   - Eco Fair / community event, wide shot

   Landscape, natural light, real people with permission, no logos of other brands. Send originals (not phone-compressed) if possible.

3. **Copy questions:** [docs/copy-review.md](copy-review.md).
