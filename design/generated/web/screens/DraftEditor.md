---
provides: ["screen:DraftEditor", "component:Release"]
mocks: []
dependsOn:
  - design/stories/web/product-02-define-the-family.md
  - design/stories/web/product-03-release-the-first-version.md
  - design/stories/web/product-07-learn-by-building.md
  - design/specs/project.md
  - design/specs/web/navigation.md
  - design/specs/web/screens/index.md
  - design/specs/web/global/ui.md
  - design/specs/domain/product.md
depHashes: {}
---

# DraftEditor (with the Release dialog)

A family's draft at `/product/families/[base]/draft`, edited in the browser and saved as a
whole. Regenerated December 2026 from stories product-02, 03 and 07.

## Files

| Piece | File |
|---|---|
| Screen | `src/routes/product/families/[base]/draft/+page.svelte` |
| Load, save, release | `src/routes/product/families/[base]/draft/+page.server.ts` |
| Sections | `src/lib/components/draft/{Parameters,Lines,Routing,Notes,Documents}.svelte` |
| Release dialog | `src/lib/components/Release.svelte` |
| Changes from the current version | `src/lib/diff.ts` |
| Component lookup | `GET /product/api/params?base=` (parameters, unit, description) |

## Layout

- Crumbs `Families › a:chan › Draft (version 1)`. A sticky bar: the base, a badge "Draft,
  version 1" in the draft color with its term mark, save state ("Saved at 9:47 AM", "Unsaved
  changes"), **Save draft**, **Release…** (disabled while unsaved, saying why).
- The description, then one sentence on what a draft is here: first draft ("nobody else sees
  or uses it until you release it") or a later one ("version 1 stays current until …").
- **Next step**, from the live definition: add parameters → save → add BOM lines (or release
  a purchased part) → release.
- Sections, each with a heading and term mark and one explaining sentence with an example:
  1. **Parameters**: the live partname pattern `a:rack(H)`; rows of name, type, unit (numbers
     only), meaning, default, lowest, highest; allowed values with meanings for choices.
     Problems show under the row as they happen (missing name or unit, duplicate, no
     choices, range reversed). After a release, a warning that renaming or reordering
     changes partnames (product-02 Q4).
  2. **BOM lines**: component (datalist of released families); once known, its description
     and partname pattern (link), one labeled input per value it takes (prefilled with its
     own names), the quantity with "in m, per ea". A line whose expressions name something
     that is not one of this family's parameters gets a warning (product-02 Q1: nothing is
     evaluated yet). A removed step is flagged. "⋯" opens script and pinned version.
  3. **Routing**: step, operation, description, then (end or another step), times; times are
     minutes and may be expressions. Operations link to ReferenceData.
  4. **Notes and QC checks** (only once there are steps), grouped by step.
  5. **Specification**, **Documents** (links, no upload: product-02 Q3).
  6. "More: explosion on orders, family script, price formula" folded away, with why.
- Empty sections say what goes there and offer **Add the first …**.
- A newer draft saved elsewhere (an agent, another machine) replaces the shown one when
  nothing here is unsaved; otherwise a banner offers "Load theirs (lose mine)" or "Keep mine
  (saving replaces theirs)".
- Leaving with unsaved changes is held with a banner (no browser dialog), and the browser's
  own prompt guards reload and close.

## Release dialog

Title "Release version N" with its term mark; what releasing checks and does (first version
vs later); changes from the current version (diff.ts, from version 2 on); change summary;
interchangeable (from version 2, with what it decides); compatibility notes; what stays
correctable afterwards. A refusal lists the failing line in words and leaves the draft. On
success: **FamilyDetail**, whose next step offers to approve the first configuration
(product-07 step 5).
