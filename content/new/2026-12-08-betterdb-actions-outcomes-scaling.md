---
title: "BetterDB Monitor adds Actions, Outcomes and cluster scaling recommendations"
date: 2026-12-08T11:01:23Z
draft: false
topics:
  - betterdb
  - openeverest
  - releases
link: https://github.com/BetterDB-inc/monitor/releases/tag/v0.58.0
summary: Every change BetterDB proposes now lands in one Actions inbox, every change it made lands in a read-only Outcomes ledger, and clusters get shard-count recommendations for scale out and scale in.
---

BetterDB Monitor 0.58.0 adds two new pages that make the monitor's suggestions reviewable. **Actions** is one inbox for every change BetterDB proposes, with a mode per kind and connection — Observe, Recommend (the default) or Approve — plus history and settings. **Outcomes** is a read-only ledger of every slot move, cache proposal, bulk delete, config fix and shard-count change, each entry saying whether it improved things, made no change, made things worse, was reverted or couldn't be measured.

Two action kinds ship in this release. **Cancel a stuck slot migration** sends `CLUSTER CANCELSLOTMIGRATIONS` once. **Config fix** reads a value, sets it, and reads it back node by node with primaries first — revertible for 24 hours — and covers a new config-drift detector: when one node of a cluster of three or more holds a value different from at least two thirds of the others for 30 minutes (commandlog and slowlog, latency monitoring, ACL log length, log level, slot stats and encoding thresholds), BetterDB proposes setting it to the value the others hold. "Stop proposing this" keeps a drift from coming back for that cluster.

Clusters also get a **scaling recommendation**. The Cluster page says "Add N shards" when CPU or memory stays over its line for most of two hours or memory is forecast to run out within 7 days — showing the rule that fired, the busiest primary and the projection, and never recommending a shard count while a slot move or key-level fix would do. Scale-in (off by default) recommends removing one shard after 14 quiet days with room to spare, down to a floor of 3 shards (1 on ElastiCache and MemoryDB). BetterDB never adds or removes nodes itself; webhooks (Pro) gain `scale.recommended` and `scale.recommendation_cleared` with `direction` `out` or `in`.

Also in this release: incidents now correlate split brain, hot-shard latency, migration redirects and membership failover into patterns; cluster-wide alerts reach webhooks scoped to any member connection of the cluster; and the OpenEverest plugin and Hub listing use the BetterDB logo (agent 1.9.1, `betterdb-openeverest` chart 0.1.1). To learn more, read the [release notes](https://github.com/BetterDB-inc/monitor/releases/tag/v0.58.0).

<!-- release-key: BetterDB-inc/monitor@v0.58.0 -->