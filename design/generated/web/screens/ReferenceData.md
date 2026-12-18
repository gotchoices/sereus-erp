---
provides: ["screen:ReferenceData"]
mocks: []
dependsOn:
  - design/stories/web/product-05-reference-data.md
  - design/stories/web/product-01-start-a-family.md
  - design/specs/project.md
  - design/specs/web/navigation.md
  - design/specs/web/global/ui.md
  - design/specs/domain/product.md
depHashes: {}
---

# ReferenceData

Units, classes and operations at `/product/reference`. Regenerated December 2026 from stories
product-05 and 01.

## Files

`src/routes/product/reference/+page.svelte` and `+page.server.ts`.

## Layout

- Title and one paragraph: the three lists every family depends on, set up first; a new
  catalog starts with a common set.
- Three sections (`#units`, `#classes`, `#operations`), each with its term mark and one
  sentence of what the list is for and what refers to it, then an editable table (one form
  per row) and an Add row with examples as placeholders.
  - Units: code, name, dimension, decimal places ("fixed" once in use, with why), conversion
    as a fraction, the count of families and parameters using it, linking to the families
    (`/product?unit=<code>`).
  - Classes: prefix, name, kind (fixed once it has families, with why), storage notes, the
    family count linking to `/product?class=<prefix>`.
  - Operations: code, description, the count of routing steps.
- Under each table: a code or prefix cannot change once added, and why (product-05 step 5).
- Refusals under the row, in words; the entry is kept.
