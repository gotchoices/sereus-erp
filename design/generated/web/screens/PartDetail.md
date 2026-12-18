---
provides: ["screen:PartDetail"]
mocks: []
dependsOn:
  - design/stories/web/product-04-approve-configurations.md
  - design/stories/web/product-06-find-and-understand.md
  - design/specs/project.md
  - design/specs/web/navigation.md
  - design/specs/web/global/ui.md
  - design/specs/domain/product.md
depHashes: {}
---

# PartDetail

One part at `/product/parts/[ref]` (ID, part number or partname). Regenerated December 2026
from stories product-04 and 06.

## Files

`src/routes/product/parts/[ref]/+page.svelte` and `+page.server.ts`.

## Layout

- Crumbs `Parts › a:chan(1200,6,75)`; the partname; the family's description; "A part (term)
  of the family `a:chan` · defined by `a:chan.1`".
- **What its values mean**: a small table, one row per value: name, meaning, value with unit
  or choice meaning (product-06 step 4).
- **Part number** (term mark): the number, "never changes once issued"; or why there is none
  yet and **Issue a number now…**, confirmed in place ("the next free number is issued and
  never changes"). Pending numbers (not yet confirmed by the other machines) are not modelled
  yet (domain/product.md, numbering while offline).
- Status (term mark) with a one-line hint; stock policy in the family's unit, with what it is
  used for; tracking and shelf life; physical; comment; **Save**.
