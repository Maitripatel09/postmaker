# Claude Code — project context

<!-- cloude-code-toolbox:mcp-skills-awareness-begin -->

### MCP & Skills awareness (Claude Code ToolBox)

_Last synced: 2026-12-14T08:50:35.995Z._

- **Full report:** `.claude/cloude-code-toolbox-mcp-skills-awareness.md` in this workspace (auto-overwritten on each scan). Use it as ground truth for configured servers and skill folders.
- **MCP:** For **live tools** in Claude Code, enable the matching server via `/mcp`. Servers are configured in `~/.claude.json` (user) and `.mcp.json` (project).
- **When the user’s task matches a server** (e.g. Confluence work and a **Confluence** / **Atlassian** MCP is listed), **prefer that server id** and plan on tool use—not only file search.
- **Skills:** Folders below contain `SKILL.md`; attach or cite paths in chat when relevant.

#### Workspace MCP

- `d:\InnovateIQ\.mcp.json` _(workspace: InnovateIQ)_ — _file missing_

_No active workspace servers in mcp.json._

#### User MCP

- `C:\Users\Maitri\.claude.json` — _no servers defined_

_No active user-scoped servers in mcp.json._

#### Project skills

- **codebase-mapper** — `d:\InnovateIQ\.agents\skills\codebase-mapper` — Analyzes existing codebases to understand structure, patterns, and technical debt

- **context-compressor** — `d:\InnovateIQ\.agents\skills\context-compressor` — Strategies for compressing context to maximize token efficiency

- **context-fetch** — `d:\InnovateIQ\.agents\skills\context-fetch` — Search-first skill to reduce unnecessary file reads by searching before loading

- **context-health-monitor** — `d:\InnovateIQ\.agents\skills\context-health-monitor` — Monitors context complexity and triggers state dumps before quality degrades

- **debugger** — `d:\InnovateIQ\.agents\skills\debugger` — Systematic debugging with persistent state and fresh context advantages

- **empirical-validation** — `d:\InnovateIQ\.agents\skills\empirical-validation` — Requires proof before marking work complete — no "trust me, it works

- **executor** — `d:\InnovateIQ\.agents\skills\executor` — Executes GSD plans with atomic commits, deviation handling, checkpoint protocols, and state management

- **plan-checker** — `d:\InnovateIQ\.agents\skills\plan-checker` — Validates plans before execution to catch issues early

- **planner** — `d:\InnovateIQ\.agents\skills\planner` — Creates executable phase plans with task breakdown, dependency analysis, and goal-backward verification

- **subagent-delegation** — `d:\InnovateIQ\.agents\skills\subagent-delegation` — Canonical protocol for delegating GSD work to native Antigravity subagents — when to delegate, how to invoke, workspace isolation modes, and the inline fallback for older IDE versions

- **token-budget** — `d:\InnovateIQ\.agents\skills\token-budget` — Manages token budget estimation and tracking to prevent context overflow

- **verifier** — `d:\InnovateIQ\.agents\skills\verifier` — Validates implemented work against spec requirements with empirical evidence

#### User skills

_None found._

<!-- cloude-code-toolbox:mcp-skills-awareness-end -->
