# Components Plan

List reusable UI components for this target.

## Instructions

- Components are shared building blocks used by multiple screens/routes
- Keep component specs **user-observable** (behavior, states, constraints)
- Implementation mapping belongs in consolidations (`design/generated/...`)

## Components

| Component Name | Spec File | Used By | Status |
|----------------|----------|---------|--------|
| Term | (global/ui.md, "Explaining terms") | every screen | planned |
| Partname | (global/ui.md, "Showing partnames and values") | FamilyDetail, PartList, PartDetail, VersionView, Search | planned |
| NextStep | (global/ui.md, "Saying what comes next") | FamilyList, FamilyDetail, DraftEditor | planned |
| Search box | (navigation.md, Shell) | top bar | planned |

## Notes

- Add/remove rows as needed
- Component spec filenames use kebab-case


