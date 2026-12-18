# Screens Plan

Screens of the **web** target, with routes and status. Draft for the owner's review
(November 2026). Keep in sync with [../navigation.md](../navigation.md).

## Screens

| Screen Name | Route | Spec File | Stories | Variants | Status |
|-------------|-------|-----------|---------|----------|--------|
| Families | FamilyList | family-list.md | product-01, 06, 07 | happy, empty, error | regenerated (December 2026: newcomer pass) |
| Family | FamilyDetail | family-detail.md | product-01, 03, 04, 06, 07 | happy, error | regenerated (December 2026) |
| Draft editor | DraftEditor | draft-editor.md | product-02, 03, 07 | happy, error | regenerated (December 2026) |
| Version | VersionView | version-view.md | product-03, 06 | happy | regenerated (December 2026) |
| Parts | PartList | part-list.md | product-04, 06 | happy, empty | regenerated (December 2026) |
| Part | PartDetail | part-detail.md | product-04, 06 | happy | regenerated (December 2026) |
| Units, classes and operations | ReferenceData | reference-data.md | product-05, product-01 | happy, empty | regenerated (December 2026) |
| Settings | Settings | settings.md | settings-01, 03–07 | happy (memory mode: a notice) | generated (slices 6–11) |
| Setup | Setup | (consolidation only) | settings-02 | new, joining | generated (slice 7) |
| Search | Search | (consolidation only) | product-06 | happy, empty | generated (December 2026) |
| Guide | Guide | (consolidation only) | product-06, product-07 | happy | generated (December 2026) |

Dialogs (specified as components): NewFamily (on FamilyList), Release (on DraftEditor),
Revise (on VersionView), ApprovePart (on FamilyDetail and PartList).

## Variants

- `happy`: the sample hydroponics catalog (or, in production, the strand's real data).
- `empty`: a catalog with no families.
- `error`: every read and write fails as `unavailable`.

## Order of slices

1. FamilyList with NewFamily (product-01).
2. DraftEditor, parameters and BOM lines first (product-02).
3. Release, FamilyDetail and VersionView (product-03).
4. ApprovePart, PartList and PartDetail (product-04).
5. ReferenceData, then Settings.

## Notes

- Spec files use kebab-case (`family-list.md` for route `FamilyList`).
