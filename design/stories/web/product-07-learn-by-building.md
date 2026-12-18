# User Story: Learn to build a family from the app

## Story Overview
As an engineer new to this app and to parametric families
I want the app to show me how a family is built, step by step, as I build my first one
So that I can set up our product lines without a manual or someone beside me

Context: A new installation has the starting set of units, classes and operations (product-05) and no families. The engineer knows their products and has drawings, but has not used this ERP, ATI's, or parametric families before. Draft added by the agent (December 2026) for the owner's review.

## What the user needs to understand
- The path from nothing to a part: **family** → **parameters** → **BOM lines** (and routing, if it is made here) → **release** → **approve a configuration** → (later) a **part number**.
- Why each step exists, in a sentence, before doing it.

## Sequence
1. On an empty catalog, the families page says what a family is and offers two ways in: **start your first family** and **read the guide**.
2. The **Guide** explains the terms in a short read and walks through one worked example, the NFT channel `a:chan`: its name and class, its three parameters (`L`, `N`, `D`), its three BOM lines (pipe, caps, net cups), its routing, its release, and one approved part. Each step shows what was entered and links to the screen where the engineer does the same for their own family.
3. Engineer starts their own family. At each stage the family page says where they are and what comes next ("Next: add its parameters"), with the control that does it.
4. While editing, every section and field explains itself on the spot (global/ui.md), with an example taken from the worked example.
5. After the release, the page offers to approve the first configuration, and explains part numbers are issued later.
6. The engineer can return to the Guide from anywhere, and the help marks lead to the matching part of it.

## Acceptance Criteria
- [ ] Someone who has never used the app can build, release and approve a simple family using only the app and its guide.
- [ ] Every stage of a family's progress names the next step and offers its control.
- [ ] The worked example in the guide matches what the screens show: same terms, same layout.
- [ ] The guide is reachable from every page, and each help mark links to its term in it.

## Questions (for the owner; the working default is used until answered)
- Q1. Should a new installation offer to load the worked example as a real family, to look at and then delete? *Default: no; the guide shows it as pictures and text, so a real catalog never holds an example by mistake. The `yarn dev` sample catalog holds it for anyone who wants to try.*
- Q2. Should the guide be a page in the app, or a document outside it? *Default: a page in the app, translated with the rest (global/ui.md, "Language").*
