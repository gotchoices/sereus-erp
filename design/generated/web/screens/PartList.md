---
provides: ["screen:PartList", "component:ApprovePart"]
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

# PartList (with the ApprovePart dialog)

Approved parts across families at `/product/parts`. Regenerated December 2026 from stories
product-04 and 06.

## Files

| Piece | File |
|---|---|
| Screen | `src/routes/product/parts/+page.svelte` |
| Load and approve | `src/routes/product/parts/+page.server.ts`, `src/lib/server/approve.ts` |
| Dialog | `src/lib/components/ApprovePart.svelte` |
| Parameters per family | `src/lib/server/params.ts` (`parametersOf`) |

## Layout

- "Parts" with its term mark and one sentence: what a part is, partname vs part number.
- Filters: partname or number, family, status.
- Table: partname with what its values mean (product-04 acceptance), part number or "no
  number yet", family (link) and description, status, tracking. Term marks on the headers.
- Empty: what approving does and **Approve the first configuration**, or, with no released
  family, a pointer to Families.

## ApprovePart dialog

Title with the family and the term mark; what approving does (no number yet). A partname to
paste (placeholder: this family's pattern, `a:rack(H)`), or one input per parameter labeled
with its name, meaning, unit, range and default; choices as a list with meanings. The
partname it becomes is previewed with its meanings. Refusals: the model's reason; an existing
part links to it; packages refused with why.
