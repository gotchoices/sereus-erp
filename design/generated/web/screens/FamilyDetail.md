---
provides: ["screen:FamilyDetail", "component:Definition", "component:Partname", "component:ConfirmButton", "component:EditFamily"]
mocks: []
dependsOn:
  - design/stories/web/product-01-start-a-family.md
  - design/stories/web/product-03-release-the-first-version.md
  - design/stories/web/product-04-approve-configurations.md
  - design/stories/web/product-06-find-and-understand.md
  - design/stories/web/product-07-learn-by-building.md
  - design/specs/project.md
  - design/specs/web/navigation.md
  - design/specs/web/screens/index.md
  - design/specs/web/global/ui.md
  - design/specs/domain/product.md
depHashes: {}
---

# FamilyDetail

One family at `/product/families/[base]`, as it is now. Regenerated December 2026 from stories
product-01, 03, 04, 06 and 07.

## Files

| Piece | File |
|---|---|
| Screen | `src/routes/product/families/[base]/+page.svelte` |
| Load and actions | `src/routes/product/families/[base]/+page.server.ts` |
| Read-only definition | `src/lib/components/Definition.svelte` |
| Partname with meanings | `src/lib/components/Partname.svelte`, `src/lib/partname.ts` |
| Confirm in place | `src/lib/components/ConfirmButton.svelte` |
| Edit dialog | `src/lib/components/EditFamily.svelte` |

## Reads

The family; its versions; the shown version in full (the current one, or the draft of a
family never released); parts; where used (with each user's description); classes, units,
operations; each BOM component's unit and description (`componentsOf`).

## Layout, top to bottom

1. Crumbs `Families › a:chan`; the base, description, and class · unit · status, each with
   its term mark.
2. **Progress** chips: Defined · Released (v1 current) · N parts approved (not for packages).
3. **Next step** (global/ui.md), by state:
   - no versions: start a draft (button);
   - never released, empty draft: add parameters, then BOM lines (open the draft);
   - never released, defined: release it from the draft;
   - released with a draft: the draft is being prepared, the current version stays current;
   - released, no parts: approve configurations (opens ApprovePart).
4. Other actions: **Edit family…** (product-01 step 6: description, status and version-strict
   always; name and unit until the first release, then shown fixed with why; a new name
   redirects to the new address); edit or start a draft (with why, in its title), discard draft and delete
   family (never released) confirmed in place with a sentence saying it cannot be undone.
5. **Definition**: "Definition, version 1 (current)" with a link to the version page, or
   "Draft, version 1: not released" in the draft color. The Definition component: spec,
   parameters (partname pattern, meaning, type, unit, range or choices in numeric order,
   default), BOM lines (component link and description, its values, quantity with the
   component's unit, condition or "always", step), routing with notes and QC under each
   step, documents. Sections with nothing in them are named in one line at the end ("Not
   given: specification, routing, and documents."). Headings and columns carry term marks.
6. **Parts**: partname with what its values mean (`L 1200 mm · N 6 · D 75 mm`), number or
   "no number yet", status. Empty: what a part is and how to approve the first. Packages:
   one line saying they are never approved as parts.
7. **Used in**: one line when none; else each family once, with description, versions and
   quantity.
8. **Versions**: history with state, release date (locale), change summary, minor revision.

## Actions

| Action | Model | After |
|---|---|---|
| `?/startDraft` | `versions.startDraft` | DraftEditor |
| `?/discardDraft` | `versions.discardDraft` | stay, "Draft v1 discarded." |
| `?/update` | `families.update` | stay, or the new address after a rename |
| `?/remove` | `families.remove` | FamilyList |
| `?/approve` | `parts.create` (`$lib/server/approve.ts`) | PartDetail, or the dialog with the reason |
