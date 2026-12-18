---
provides: ["screen:VersionView", "component:Revise"]
mocks: []
dependsOn:
  - design/stories/web/product-03-release-the-first-version.md
  - design/stories/web/product-06-find-and-understand.md
  - design/specs/project.md
  - design/specs/web/navigation.md
  - design/specs/web/global/ui.md
  - design/specs/domain/product.md
depHashes: {}
---

# VersionView (with the Revise dialog)

A released version at `/product/families/[base]/v/[ver]`, read-only, as of a minor revision
(`?minor=N`). A draft's URL redirects to DraftEditor. Regenerated December 2026 from stories
product-03 and 06.

## Files

| Piece | File |
|---|---|
| Screen | `src/routes/product/families/[base]/v/[ver]/+page.svelte` |
| Load, revise, start draft | `src/routes/product/families/[base]/v/[ver]/+page.server.ts` |
| Minor revision dialog | `src/lib/components/Revise.svelte` |
| Machine names | `src/lib/server/people.ts` |

## Layout

- Crumbs `Families › a:chan › Version 1`; `a:chan.1` (`.1.2` as of minor 2), state and
  "current" with the version term; description; "Released Dec 18, 2026 by <machine name>"
  (time on hover), interchangeable with the previous version (from v2), change summary,
  compatibility notes.
- Not current: a note in the draft color that this version is kept for the parts made to it,
  with a link to the current one.
- **Two kinds of change**, side by side (product-03 acceptance): *Change what is built* →
  start (or edit) the next draft, saying the current version stays current; *Correct the
  documentation* → a minor revision, saying earlier wording stays readable.
- Minor revisions: "show as of" and the list (by machine name).
- The definition (Definition component, as on FamilyDetail).

## Revise dialog

Times, notes and QC, documents, and a summary; refuses to record nothing. People are named by
machine label, never by ID.
