---
provides: ["screen:FamilyList", "component:NewFamily", "component:AppShell", "component:Term", "component:NextStep", "component:Crumbs", "component:SearchBox"]
mocks: []   # no JSON fixtures: variants come from the in-memory catalog (design/specs/project.md, Data Strategy)
dependsOn:
  - design/stories/web/product-01-start-a-family.md
  - design/stories/web/product-06-find-and-understand.md
  - design/stories/web/product-07-learn-by-building.md
  - design/specs/project.md
  - design/specs/web/navigation.md
  - design/specs/web/screens/index.md
  - design/specs/web/components/index.md
  - design/specs/web/global/ui.md
  - design/specs/web/global/glossary.md
  - design/specs/web/global/toolchain.md
  - design/specs/domain/product.md
depHashes: {}
---

# FamilyList (with NewFamily, the app shell and the shared components)

Regenerated December 2026 from stories product-01, 06 and 07 and the UI rules for newcomers
(global/ui.md). Regenerable; human specs win.

## Files

| Piece | File |
|---|---|
| Screen | `src/routes/product/+page.svelte` |
| Load and create action | `src/routes/product/+page.server.ts` |
| New family dialog | `src/lib/components/NewFamily.svelte` |
| App shell (top bar) | `src/routes/+layout.svelte`, `+layout.server.ts` |
| Product sub-navigation | `src/routes/product/+layout.svelte` |
| Messages | `messages/en/*.json` (Paraglide, `src/lib/i18n.ts`) |
| Term, NextStep, Crumbs | `src/lib/components/{Term,NextStep,Crumbs}.svelte` |

## Shared pieces (every screen)

- **Messages.** Every visible string is `m.<key>()` from `messages/en/app.json` (screens),
  `glossary.json` (generated from global/glossary.md by `yarn glossary`), `guide.json` and
  `settings.json`. `rich()` renders a message's backticks as code and `[text](/path)` as a
  link, escaping everything else. Numbers, dates and lists go through `num`, `day`, `dayTime`,
  `list` (locale formatting). Coded values (statuses, kinds, types) have words in
  `src/lib/words.ts`. Model refusals map to `rule_<Rule>` messages (`src/lib/errors.ts`).
- **Term.** `<Term id="family" />`: the term with a small round "?" after it; the button opens
  an HTML popover with the glossary entry and a "More in the guide" link to `/guide#<id>`.
  Escape, a click elsewhere, and the keyboard work without script code (popover attribute);
  the popover is placed under its mark when it opens. Marked once per heading or column.
- **NextStep.** A blue-edged line, "Next:" and a sentence, with the control that does it.
- **Crumbs.** The path back, `Families › a:chan › Draft (version 1)`.
- **Live pages** (product-06 step 7). The root layout listens to `/events` (server-sent
  events, `src/routes/events/+server.ts`) and reloads the page's data (`invalidateAll`) a
  quarter second after a `catalog` event. Events come from `src/lib/server/live.ts`: every
  successful model write made in this process (the model is wrapped by `announcing` in
  `backendFor`), and Sereus's table watch on the catalog strand (`Installation.watchCatalog`)
  for commits copied in from other machines. The draft editor keeps unsaved edits (below).
- **Top bar.** WyattERP, Product, the one search box (GET `/product/search?q=`), the
  catalog's name, the connection status, Guide, Settings. The search is shown once the
  installation is ready; the Guide always (it is reachable before setup).

## FamilyList

- Heading "Families" with its term mark; one muted sentence of what a family is, linking to
  the Guide.
- Filters: text (name or description), class, status (active by default, "any status").
  `?unit=<code>` (from ReferenceData's counts) narrows to one unit and shows "Counted in mm.
  Clear filters".
- Table: family (link), description, class name, unit, versions ("v1 current", "draft v1,
  never released" in the draft color), parts count, status. Headers carry term marks.
- Count line: "5 families" / "3 of 5 families" (plural message).
- **Empty catalog** (product-07 step 1): a short paragraph of what families are for, and two
  ways in, **Start your first family** and **Read the guide** (with how long it takes). With
  no classes or units: why they are needed and a button to set them up (product-01 Q1).
- `?new=1` opens the dialog (the Guide links here).

## NewFamily dialog

- An intro sentence, then each field with its hint under it, before anything is wrong:
  - Name (term mark): the shape `a:chan`; once a prefix is typed, "Class `a`: Assemblies
    (part)"; an unknown prefix names the known classes and links to add one; a malformed name
    says the rule.
  - Unit (term mark): what it is counted in, `ea` and `m` as examples.
  - Description: an example.
- What happens next: "Creating it opens its draft, version 1 …".
- Refusals (`familyCreateError`) say the rule and keep the entry. On success the new family
  opens on its **DraftEditor** (navigation.md).
