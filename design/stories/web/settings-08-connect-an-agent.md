# User Story: Connect an AI agent

## Story Overview
As someone using WyattERP
I want to let an AI agent work with the catalog for me
So that it can look things up, build families and approve parts the way I would, and learn
how from the app itself

Context: The agent connects through MCP (domain/mcp.md). It can do whatever the app's
screens can do, with the same rules, except grant or remove access. Added by the agent
(December 2026); the design was approved by the owner.

## What the user needs to understand
- An agent connected this way acts as this machine: what it changes is changed for everyone,
  like the user's own edits.
- An **access key** lets one agent in. It is shown once; it can be removed at any time, which
  shuts that agent out.

## Sequence
1. User opens Settings and finds **Connect an AI agent**, with a sentence of what it does.
2. User names the connection ("Claude on my desktop") and turns it on.
3. The app shows, ready to copy: the address, the access key, a command that adds the server
   to a common agent (Claude Code), the JSON for others, and a **short prompt** to paste into
   a fresh agent so it reads the guide first.
4. The key is listed under the connections with when it was last used; the user can remove it.
5. Turning the agent server off ends every connection; turning it on again needs no restart.
6. On a computer only they use, the user may choose **no key needed on this computer** instead of keys: the setup to copy is then just the address, and the prompt.

## Acceptance Criteria
- [ ] From pressing the button to a working agent takes one copy and one paste (plus the
      agent's own "add server" step).
- [ ] An agent given only the prompt can read the guide and build, release and approve a
      simple family.
- [ ] A removed key is refused at once.
- [ ] Nothing about agents is reachable from another computer, or from a web page, with or without keys.
- [ ] The section is short: one line per item, each longer explanation behind a "?".

## Questions (for the owner; the working default is used until answered)
- See docs/legacy/Questions.md §I (Q48–Q51).
