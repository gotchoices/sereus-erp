# UI Spec

Rules every screen of the web target follows. Screen specs and consolidations may add to them,
never contradict them. Draft for the owner's review (December 2026).

theme: system                # system | light | dark

colors:
  # Light mode
  backgroundLight: "#ffffff"
  textPrimaryLight: "#111111"
  textSecondaryLight: "#555555"
  borderLight: "#dddddd"
  # Dark mode
  backgroundDark: "#0a0a0a"
  textPrimaryDark: "#eeeeee"
  textSecondaryDark: "#bbbbbb"
  borderDark: "#333333"

typography:
  fontFamily: "system-ui, -apple-system, sans-serif"
  title:
    size: 1.5rem
    weight: 600
  body:
    size: 1rem
    weight: 400

## Who it is for

An engineer who has never seen this ERP, or ATI's, and has never worked with parametric
families. They should be able to learn from the screens alone how to set up and build a
family, without a manual or a person beside them. Every rule below serves that.

## Explaining terms

* Every catalog term on a page (family, class, unit, parameter, partname, BOM line, routing,
  version, draft, part, part number…) is explained **within reach, without leaving the
  page**: a small help mark beside the term's first appearance (a heading, a column, a field
  label) that opens one or two sentences and an example. It closes with Escape or a click
  elsewhere, and works from the keyboard.
* The explanations come from one glossary ([glossary.md](glossary.md)), so a term reads the
  same everywhere. Each explanation links to the **Guide** page, where all of them are
  gathered with a worked example (navigation.md).
* A help mark is quiet: small, muted, never in the way of reading the data. A term is marked
  once per section, not at every use.
* A form field that has rules says them under the field before they are broken: what a valid
  entry looks like, with an example (`a:chan`: a class letter, a colon, a short name).

## Saying what comes next

* A screen whose work is not finished says what comes next, in a sentence, with the control
  that does it: a new family's draft says "add its parameters", then "add its components",
  then "release it", as each step is reached.
* An empty list or section says in one line what would be there and offers to add the first
  entry. It shows no empty table and no stack of empty headings.
* The family page shows the family's progress: defined, released, parts approved, so the
  next step is never a guess.

## Showing partnames and values

* A partname is shown with what its values mean wherever space allows: `a:chan(1200,6,75)`
  with `L` 1200 mm · `N` 6 · `D` 75 mm beside it or on hover, from the family's parameters.
  A bare partname is never the only thing shown on a part's own page.
* Numbers, dates and units are formatted for the reader's locale (see Language). A date
  shows the day; the time when it matters (a release on the same day as another).
* People are shown by name (a machine's or owner key's label), never by a key or peer ID,
  except on Settings where IDs are what is being shown.

## Messages

* Every refusal says, in words: what was refused, which rule refused it, and what to do,
  next to the entry it concerns. Nothing typed is lost.
* No message shows a code, a stack trace or a database term (`constraint`, `foreign key`,
  `ULID`). Those go to the server log.
* A change that cannot be undone (release, remove, discard a draft) says so before it is
  confirmed, in one sentence.

## Orientation

* The top bar shows the section, the catalog's name, and the one search box
  (navigation.md). A page title says what the page is (`a:chan`, not "Family").
* Every page below a section shows its path back (Families › `a:chan` › Draft).
* A draft and a released version never look alike: a draft is marked as such at the top of
  the page, with its version number, everywhere it appears.

## Language

* Every text the app shows is a message with a key, in one catalog per language, from the
  first screen generated. English is the only language for now. Adding one is then a
  translation, not a code change.
* That includes the glossary explanations, the guide, every label and every message; it
  excludes data (family descriptions, specs, notes), which are shown as entered.
* Numbers, dates and quantities go through the locale's formatting, never string building.
  Partnames are the exception: their values are always written in the canonical form
  (product.md §3), in any language.
* Text is never built by joining fragments in code ("1 part" + "s"): plurals and word order
  belong to the message.

## Density

* The web target is a workbench: lists are compact tables, and a family's definition fits
  on one screen at typical sizes. Help and guidance add sentences, not panels: a page full of
  explanation is a failure of the first rule as much as a page with none.
* A screen shows one short line where a newcomer needs a word of explanation; anything longer
  (why, what happens next, caveats) waits behind a "?" beside it (a Hint, like a term's help
  mark), not in a paragraph on the page (owner, December 2026). Section explanations on the
  draft editor and Settings are the next to follow this.
