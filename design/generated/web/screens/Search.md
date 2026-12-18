---
provides: ["screen:Search"]
mocks: []
dependsOn:
  - design/stories/web/product-06-find-and-understand.md
  - design/specs/web/navigation.md
  - design/specs/web/global/ui.md
  - design/specs/domain/product.md
depHashes: {}
---

# Search

The top bar's one search (product-06 Q1), at `/product/search?q=…`.

## Files

`src/routes/product/search/+page.svelte` and `+page.server.ts`.

## Behavior

1. A part number or a partname, in any spelling of its values (`a:chan(1200.0, 06, 75)`),
   opens that part (`parts.get({ partname })`, which also takes numbers).
2. An exact family name opens the family.
3. Otherwise a list: families matching name or description, and parts whose partname contains
   the text or whose number starts with it, each with what its values mean. At most 100 of
   each, with a line saying to narrow the search.
4. A valid configuration of a family that is not a part says so ("a valid configuration of
   `a:chan`, but nobody has approved it") with a link to the family's parts; an invalid one
   says why, in the model's words.
5. Nothing found: one line, and what can be searched for.
