# Claude Code ToolBox — MCP & Skills awareness

_Generated: 2026-12-14T08:50:35.976Z_

## How to use this report

- **Saved copy:** This file is **`.claude/cloude-code-toolbox-mcp-skills-awareness.md`** — refreshed whenever the toolbox runs an MCP & Skills scan (including on workspace open when auto-scan is enabled). It is meant for **Claude Code workspace context** together with `CLAUDE.md` (which gets a shorter replaceable summary when auto-merge is on).
- **MCP:** Lists **configured** servers from Claude Code config (`~/.claude.json` for user scope, `.mcp.json` for project scope). Use `/mcp` in the Claude Code panel to connect servers for your session.
- **Skills:** **On-disk** folders with `SKILL.md`. Claude Code does not auto-load them; attach `SKILL.md` or paths in chat when useful.
- **Task routing:** When the user’s request matches a server’s purpose (e.g. Confluence → Confluence/Atlassian MCP), prefer that **server id** from the tables below.

---

## MCP — workspace

Workspace `mcp.json` _(folder: InnovateIQ)_

- **d:\InnovateIQ\.mcp.json** — _File missing_

_No active workspace servers in mcp.json._

## MCP — user profile

- **C:\Users\Maitri\.claude.json** — _File exists — no servers defined_

_No active user-scoped servers in mcp.json._

## Skills (local `SKILL.md` folders)

### Project-scoped

- **codebase-mapper** — `d:\InnovateIQ\.agents\skills\codebase-mapper`
  - Analyzes existing codebases to understand structure, patterns, and technical debt

- **context-compressor** — `d:\InnovateIQ\.agents\skills\context-compressor`
  - Strategies for compressing context to maximize token efficiency

- **context-fetch** — `d:\InnovateIQ\.agents\skills\context-fetch`
  - Search-first skill to reduce unnecessary file reads by searching before loading

- **context-health-monitor** — `d:\InnovateIQ\.agents\skills\context-health-monitor`
  - Monitors context complexity and triggers state dumps before quality degrades

- **debugger** — `d:\InnovateIQ\.agents\skills\debugger`
  - Systematic debugging with persistent state and fresh context advantages

- **empirical-validation** — `d:\InnovateIQ\.agents\skills\empirical-validation`
  - Requires proof before marking work complete — no "trust me, it works

- **executor** — `d:\InnovateIQ\.agents\skills\executor`
  - Executes GSD plans with atomic commits, deviation handling, checkpoint protocols, and state management

- **plan-checker** — `d:\InnovateIQ\.agents\skills\plan-checker`
  - Validates plans before execution to catch issues early

- **planner** — `d:\InnovateIQ\.agents\skills\planner`
  - Creates executable phase plans with task breakdown, dependency analysis, and goal-backward verification

- **subagent-delegation** — `d:\InnovateIQ\.agents\skills\subagent-delegation`
  - Canonical protocol for delegating GSD work to native Antigravity subagents — when to delegate, how to invoke, workspace isolation modes, and the inline fallback for older IDE versions

- **token-budget** — `d:\InnovateIQ\.agents\skills\token-budget`
  - Manages token budget estimation and tracking to prevent context overflow

- **verifier** — `d:\InnovateIQ\.agents\skills\verifier`
  - Validates implemented work against spec requirements with empirical evidence

### User-scoped

_None found._

---

## Suggested next steps

- **MCP:** Use this extension’s hub **MCP** tab, or `claude mcp list` in the terminal. In Claude Code, use `/mcp` to connect servers for the session.
- **Edit config:** Open `~/.claude.json` (user MCP) or `<workspace>/.mcp.json` (project MCP) via the extension commands.
- **Refresh this report:** run **Intelligence — scan MCP & Skills awareness** again after changing MCP config or adding skills.

_Report from Claude Code ToolBox extension._
