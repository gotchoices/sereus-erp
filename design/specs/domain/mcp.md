# Agents: the MCP interface

Status: **approved design** (owner, December 2026; Q48–Q51 on working defaults). How an AI agent works with
WyattERP: through an MCP (Model Context Protocol) server that offers everything the user
interface offers, and teaches the agent how to use it. Like the rest of the domain contract,
this says what and why, not how a screen looks; the web app's control that turns it on is
story settings-08.

## 1. Why, and the parity rule

An agent should be able to do anything a person can do in the app, and to learn the catalog
as quickly as a person can from the help marks and the Guide.

* **Parity.** Every action a user interface offers MUST have a matching tool, with the same
  rules, the same refusals and the same words. A slice that adds an action to a screen adds
  its tool in the same change; a test lists both and fails when they differ (§7).
* **One implementation.** Tools call the same model operations the screens call (`@wyatt/core`
  and `@wyatt/node`). There is no second path to the data, so an agent can never do what the
  rules forbid a person.
* **One explanation.** What the agent reads is what a person reads: the glossary, the Guide
  and the messages (design/specs/web/global/glossary.md, ui.md "Language"). Nothing is
  written twice for agents.

## 2. What the server offers

### Tools

One tool per user action, named `<area>_<verb>` (`family_create`, `draft_save`,
`version_release`, `part_approve`, `part_number`, `unit_put`, `catalog_search`). Each has:

* a description that says what it does, when to use it and what it refuses, in a sentence or
  two, with the glossary's example where one helps;
* an input schema with each field described (units, allowed values, examples), and an output
  schema;
* annotations: read-only, or changes data; and for a change that cannot be undone (release,
  delete a family, discard a draft, issue a part number), marked destructive.

Reads mirror the screens: list and find families, read a family with its current definition,
read a version (as of a minor revision), list and read parts, where a family is used,
reference data with use counts, search. Writes mirror the actions: start, save and discard a
draft, release, revise, approve a configuration, issue a part number, update a part, put a
unit, class or operation, create, update and delete a family.

A partname is accepted wherever a part is (`a:chan(1200,6,75)`), as in the search box.
Results carry what values mean (parameter names, units), as the screens show them.

### Learning: instructions, resources and a prompt

* **Server instructions** (sent when an agent connects): a short paragraph of what WyattERP
  is, the path from nothing to a part, and where to read more: the resources below.
* **Resources**, read-only:
  * `wyatt://guide`: the Guide, as text: the path, the worked `a:chan` example, all terms;
  * `wyatt://glossary` and `wyatt://glossary/<term>`: the term explanations;
  * `wyatt://catalog/summary`: this catalog's name and purpose, its units, classes and
    operations, how many families and parts it holds, and what is in progress (drafts);
  * `wyatt://family/<base>`: a family as its page shows it, for reference by URI.
* **A tool, `guide_read`**, gives the same texts (topic `guide`, `summary`, `glossary` or a term
  id), because not every client lets an agent read resources. Instructions and the prompt
  point to it first.
* **A prompt**, `orient`: asks the agent to read the guide and the summary, then say what it
  understood and what it would do first.

### Errors

A refusal returns the same sentence the app shows (what was refused, which rule, what to do),
as a tool error the agent can read and act on, never a code or a stack trace.

## 3. Who may connect

* The server runs **inside the app the user has open** (the web app's own process), on this
  computer only (`127.0.0.1`), at the app's own port under `/mcp` (Streamable HTTP). It is
  **off** until the user turns it on (story settings-08).
* Each connection the user makes is a **named access key** ("Claude on my desktop"): a bearer
  token shown once, listed in Settings with when it was last used, and revocable. No token,
  or a revoked one, is refused.
* A key is set up **once per agent program** (Claude Code, Claude Desktop…), in that program's
  MCP settings, not per conversation. The user MAY instead turn on **keyless access**: any
  program on this computer may connect without a key (owner, December 2026). Simplest on a
  computer one person uses; it is shown as a choice beside the keys.
* Whatever the access mode, a request is refused unless it is addressed to this computer
  (`localhost`, `127.0.0.1`) and comes from no web page or from the app's own page: a web page
  can reach localhost from the browser, and DNS rebinding can make another name point here.
* An agent acts **as this machine**, with this machine's rights. Changes are recorded like the
  user's (Open: whether the history also names the access key; Questions Q51).
* Operations that grant or remove access (invitations, owner grants, recovery keys, removing a
  machine, exporting an owner key, restore) are **not** offered to agents in the first version
  (Open: Q48). Their absence is listed, with the reason, in the server instructions, so an
  agent can tell the user to do it in the app.

## 4. Lifecycle

* Turned on from the app; it stays on while the app runs, and comes back on when the app is
  started again, until the user turns it off. Turning it off ends every connection.
* Turning it on never needs a restart, a terminal or a configuration file.

## 5. What the user is given to hand to an agent

When the user turns it on, the app shows:

1. the address (`http://localhost:5180/mcp`) and the new access key;
2. a ready command for common agents (for Claude Code:
   `claude mcp add --transport http wyatt http://localhost:5180/mcp --header "Authorization: Bearer <key>"`)
   and the equivalent JSON for clients configured by file;
3. **a short prompt to paste into a fresh agent**: only where to connect and what to call to
   get oriented (owner, December 2026):

   > Connect to the WyattERP MCP server "wyatt" at http://localhost:5180/mcp and call its
   > guide_read tool to get oriented (search for it if your tools load on demand). If you
   > can't reach it, stop and tell me.

   Everything else, including how the agent must work (only the changes asked for, ask before
   destructive tools, never work around the tools through the app's code or database), comes
   from the orientation: the server instructions, repeated at the top of `guide_read`, since
   not every client shows instructions to the model. The add-server command uses Claude Code's
   user scope, so the server is there from any directory.

## 6. Other clients

The `wyatt` command MAY offer the same server later (`wyatt mcp`), for a server machine or for
agents that only speak stdio. It would be the same server, moved into a package (`packages/mcp`) and started by
`@wyatt/node` (Q49). Today it lives in the web app (`apps/web/src/lib/server/mcp`), because
its words are the app's messages; moving it means moving those messages with it.

## 7. Keeping parity

* The tool list lives in one registry that names, for each tool, the screen action it
  matches. A test fails when a screen's form action has no tool (or the other way round),
  unless the registry says why (§3's excluded operations).
* Tool descriptions, resource text and instructions are messages, in the user's language when
  the app has more than one.
