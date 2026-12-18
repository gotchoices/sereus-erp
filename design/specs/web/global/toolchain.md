# Toolchain Spec

language: ts
packageManager: yarn
adapter: auto

i18n: paraglide             # inlang Paraglide JS: message catalogs per language, keys checked at build
languages: [en]              # the first and only language for now (global/ui.md, "Language")

notes:
- Adjust as needed; regenerate to apply.
- Every user-visible string is a message from the start, including the glossary (global/glossary.md).
