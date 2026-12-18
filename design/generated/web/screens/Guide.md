---
provides: ["screen:Guide"]
mocks: []
dependsOn:
  - design/stories/web/product-07-learn-by-building.md
  - design/stories/web/product-06-find-and-understand.md
  - design/specs/web/navigation.md
  - design/specs/web/global/ui.md
  - design/specs/web/global/glossary.md
depHashes: {}
---

# Guide

`/guide`, reachable from the top bar on every page (also before setup), and from every help
mark (`/guide#<term>`). Story product-07, product-06 Q2.

## Files

| Piece | File |
|---|---|
| Screen | `src/routes/guide/+page.svelte` |
| Worked example data | `src/lib/guide-example.ts` (mirrors `packages/core/src/catalog/sample.ts`) |
| Words | `messages/en/guide.json`, `messages/en/glossary.json` |

## Content

1. One paragraph: what the catalog is for, a partname read aloud.
2. **From nothing to a part**: eight numbered steps (reference data, start a family,
   parameters, BOM lines, routing, release, approve, part numbers later), each with why in a
   sentence and where in the app it is done (links where the place is fixed).
3. **Worked example: the NFT grow channel** `a:chan`, step by step: its purchased components
   first (and why they must be released first), the family's name and unit, parameters, BOM
   lines, routing with notes and QC, release, one approved part with its meanings. Each
   "what the app shows" box is drawn with the screens' own components (Definition, Partname),
   so the example and the screens cannot drift apart (product-07 acceptance). A closing note:
   `yarn dev` holds the example as a real catalog; a real catalog never does (product-07 Q1).
4. **Terms**: every glossary entry by section, each with its id as the anchor; the targeted
   entry is highlighted.
