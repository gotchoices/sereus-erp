# Glossary

The explanations the web app shows beside its terms (ui.md, "Explaining terms") and gathers on
the Guide page. One entry per term: a sentence or two, then an example. The app uses this
wording as written; changes here change the app.

Draft for the owner's review (December 2026). Examples use the sample hydroponics catalog.

## The catalog

**Catalog.** All the product definitions of this company: families, their versions and their
approved parts, kept on every machine of the installation. *A company may keep more than one
catalog, kept apart.*

**Family.** One definition of a product line. Instead of listing every length and size as a
separate part, a family has parameters, and each set of values is one configuration of it.
*`a:chan`, the NFT grow channel, comes in any length, number of planting sites and pipe diameter.*

**Class.** The kind of product a family is, named by the letter before the colon in its
name. A class says whether its families are stocked parts, packages sold and then exploded
into parts, or custom one-off items. *In `a:chan`, `a` is the class Assemblies; `b` is
Purchased parts.*

**Family name.** A class letter, a colon and a short name, unique in the catalog. It cannot be
changed once a version has been released, because partnames are built from it. *`a:chan`,
`b:pipe`, `@:tower`.*

**Unit.** What one of a family is counted in. Quantities of it, on BOM lines and in stock, are
in this unit. *Channels are counted in `ea` (each); pipe in `m` (meters).*

**Status (family).** Whether a family may be used for new work: active; restricted (no new
orders or purchases); obsolete. *An old channel design is set to restricted while its stock
is used up.*

## Defining a family

**Parameter.** A value that varies from one configuration to the next, with its name, units
and allowed range or choices. The parameters' order sets the order of values in a partname.
*`a:chan` has `L` (length, mm), `N` (planting sites) and `D` (pipe diameter: 75 or 100 mm).*

**Parameter type.** A number (in the parameter's units, within an optional range), a choice
from a list, or free text (rarely needed: prefer a choice). *`D` is a choice: 75 or 100.*

**Default.** The value a parameter takes when a configuration leaves it blank. *`D` defaults
to 75.*

**Partname.** A configuration's name: the family name and its parameter values in order. It
says exactly what the part is, so engineers use it instead of a number. *`a:chan(1200,6,75)`
is a 1200 mm channel with 6 planting sites, of 75 mm pipe.*

**BOM line.** One component of the family: which component family goes in, how its
parameters follow from this family's, and how many per one of this family. *A channel uses
`L / 1000` m of `b:pipe` of diameter `D`, two `b:cap` of the same diameter, and `N` of
`b:netcup`.*

**Expression.** A small formula over the family's parameters, used for a component's
parameters, its quantity and its condition. *`L / 1000`, `round(L / 200)`, `D`.*

**Condition.** An optional expression on a BOM line: when it is false, the line does not
apply to that configuration. *A drain fitting only when the length is over 2 m: `L > 2000`.*

**Routing.** The sequence of work steps that makes the family: which operation, in what
order, with optional times. BOM lines can name the step that uses them. A family with no
routing is bought or assembled in one step. *Cut the pipe, drill the planting sites, fit
the caps.*

**Operation.** A kind of work, from the catalog's list, that a routing step performs.
*`cut`, `drill`, `assy`, `test`.*

**Work note.** An instruction for a routing step, with an optional drawing or document.
*"Deburr both ends after cutting."*

**QC check.** What to check at a step: a measurement with its nominal value and limits, or
pass/fail. *Planting hole 51 mm, 50.5 to 52.*

**Spec.** The family's specification text, as long as it needs to be. *Materials, standards,
finishes.*

## Versions

**Version.** A fixed snapshot of a family's definition, numbered 1, 2, 3… Parts built or
ordered keep referring to the version they were made to, so old versions stay readable.

**Current version.** The released version used wherever no version is named: for new parts,
orders and builds. *`a:chan` v2 is current; v1 is kept for the channels already built.*

**Draft.** The next version being prepared. A family has at most one. It can be changed
freely, and nothing uses it until it is released. *Starting a draft copies the current
version, so only the changes need entering.*

**Release.** Fixing a draft as the new current version. The app checks it first (every
component exists and is released, each line gives the right number of values). A released
version is never edited again: changes go into a new draft.

**Minor revision.** A correction to a released version's work notes, QC checks or documents
that does not change what is built. It is recorded, so the earlier wording stays readable.
*Fixing a typo in a step's instructions.*

**Interchangeable.** Whether a part built to a new version can stand in for one built to the
previous version: same form, fit and function. Said when a version from 2 on is released.

**Change summary.** What changed in a version and why, written when it is released.

## Parts

**Part.** A configuration someone has approved to stock, buy or sell. A family describes
every possible configuration; only the ones a business actually uses become parts.
*`a:chan(1200,6,75)` is approved; a 1500 mm channel is not, until someone needs it.*

**Approve a configuration.** Make a configuration a part, by its values or its partname. It
gets no part number yet.

**Part number.** A short number for orders, purchase orders, labels and stock. It is issued
only when one of those first needs it, so numbers are not wasted on parts nobody uses, and
it never changes once confirmed. *`1234`.*

**Pending (part number).** A number this machine has taken but the others have not yet
confirmed. It is final once confirmed; until then it is not printed.

**Status (part).** Whether a part may be used: proposed (approved, not yet in use); active;
restricted (no new orders or purchases); obsolete.

**Package.** A family that is sold but never stocked: an order for it is exploded into the
parts it is made of. Packages are not approved as parts and have no part numbers. *`@:tower`,
the starter kit.*

**Tracking.** Whether a part's units are traced: not at all, by the run that built them, or
by serial number.

**Used in.** The families whose BOM lines name this family as a component. *`b:pipe` is used
in `a:chan`.*

## Units, classes and operations

**Class kind.** Part (its configurations are stocked), package (sold, then exploded into
parts) or custom (made to order, expected to be used once).

**Dimension.** What a unit measures: count, length, area, volume, mass or time. Units of one
dimension convert into each other.

**Decimal places.** How many decimal places quantities in this unit keep. Fixed once anything
is counted in the unit, because stored quantities would change meaning.

**Conversion.** How many of the dimension's base unit one of this unit is. *`mm` is 1/1000 of
`m`.*

## The installation (Settings)

**Installation.** One company's WyattERP: its data, kept on each of its machines and shared
between them.

**Machine.** One running copy: the web app on a desktop, or a server. Each has a name people
choose.

**Owner key.** The key that admits and removes machines and starts catalogs. Whoever holds one
is an owner of the installation.

**Recovery key.** An owner grant kept offline, to become an owner again if every owner machine
is lost.

**Invitation.** A one-time text that lets one new machine join the installation.
