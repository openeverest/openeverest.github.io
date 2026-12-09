---
title: "BetterDB Monitor introduces a placement autopilot that moves hot shards for you"
date: 2026-12-08T11:01:23Z
draft: false
topics:
  - betterdb
  - openeverest
  - releases
link: https://github.com/BetterDB-inc/monitor/releases/tag/v0.58.0
summary: BetterDB Monitor 0.58.0 proposes, runs, verifies and rolls back slot moves for hot shards — in Approve mode (Pro) or fully automatic on Enterprise.
---

BetterDB Monitor 0.58.0 ships a placement autopilot: when a hot shard's sustained trigger fires, the monitor proposes a slot move sized to what is left of the hourly budget, runs it one step at a time under a per-second ping guard, measures the result on node CPU, and rolls back a move that made things worse.

Two modes are available. In **Approve mode** (Pro), every proposal waits for an admin — on the new Actions page, over the API, or via four new MCP tools. Confirmations repeat the moves, warnings and policy rules; proposals expire after 30 minutes and answer `409 plan_changed` if the plan shifted since it was shown. In **Auto mode** (Enterprise, gated behind `BETTERDB_PLACEMENT_AUTO=true` and an admin opt-in typed in the web UI), moves run on their own within half the hourly budget, one action per cluster at a time, outside maintenance windows and quarantined shards — and the card always says why Auto holds a plan.

Safety is layered end to end: every step is claimed in storage before it is sent, so a move survives a restart and two monitors never send the same step; each step pings every node of the source and target shard each second and aborts if a node stays slower than `max(50 ms, abortLatencyMs, 3 × its baseline)` for 5 seconds. After a move settles, node CPU is compared with the projection over `verifyMinutes` and judged `pass`, `ineffective`, `worse` or `inconclusive` — a move that made a target worse is rolled back automatically when `autoRollback` is on, and its shards are quarantined for 24 hours. Manual rollbacks are possible for 24 hours from the Slot placement card, `POST /anomaly/placement/actions/:id/rollback`, or the MCP `rollback_placement_action` tool.

Slot moves that BetterDB did not start pause Auto, and Auto drops back to Approve when the connection's host changes, the cluster stops supporting it, two moves since opt-in were judged worse or unhelpful, or a policy save loosens a rule.

MCP 1.8.0 adds the matching toolset — `list_placement_actions`, `approve_placement_action`, `reject_placement_action`, `cancel_placement_action` and `rollback_placement_action` (Pro) — and `get_placement_action` status reads now describe the new modes, fields and support reasons. Errors from the monitor now carry the server's own message instead of only a status code. Webhooks (Pro) gain `placement.action.proposed`, `placement.action.started`, `placement.action.completed` (with the verdict and its window), `placement.action.rolled_back` and `placement.mode.changed`.

Upgrade notes: new settings `BETTERDB_PLACEMENT_AUTO` and `BETTERDB_CONFIG_ACTIONS` (both default `false`); `BETTERDB_SLOT_MIGRATION=true` is still required for any slot move; managed services (ElastiCache, MemoryDB) are detected and offer no slot moves; clusters whose loaded modules don't support atomic slot migration (for example the `valkey/valkey-bundle` image with ldap, bloom, search and json) report `module_unsupported` and block Approve/Auto while Recommend still shows the plan. Storage changes are additive (new `actions` tables, scaling tables and columns; an index built at startup on large `anomaly_events` tables). ACL additions: config fixes need `+config|set`, cancelling a stuck migration needs `+cluster|cancelslotmigrations`. To learn more, read the [release notes](https://github.com/BetterDB-inc/monitor/releases/tag/v0.58.0).

<!-- release-key: BetterDB-inc/monitor@v0.58.0 -->
<!-- release-key: BetterDB-inc/monitor@mcp-v1.8.0 -->