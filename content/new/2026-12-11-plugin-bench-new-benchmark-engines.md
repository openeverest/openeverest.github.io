---
title: "Plugin Bench adds MariaDB, Valkey, and HammerDB TPROC-C benchmarking"
date: 2026-12-11T14:39:56
draft: false
topics:
 - benchmarking
 - openeverest
 - releases
link: https://github.com/openeverest/plugin-bench/releases/tag/v0.4.0
summary: Plugin Bench v0.4.0 adds three new benchmarking engines — MariaDB, Valkey with Memtier, and HammerDB TPROC-C — plus hardened runner images for restricted Kubernetes clusters.
---

Plugin Bench v0.4.0 expands from PostgreSQL-only sysbench/pgbench coverage to three new benchmark engines, each wired end-to-end through the backend and the benchmark tab in the UI:

- **MariaDB** — full benchmark backend and UI integration, so MariaDB clusters can be load-tested alongside PostgreSQL without leaving OpenEverest.
- **Valkey** — a dedicated Valkey benchmark backend with a Memtier runner image. The runner stops cleanly on the first benchmark error, and the required ACLs are documented so results are reproducible. Single-shard Valkey clusters are now handled correctly.
- **HammerDB TPROC-C** — a TPROC-C runner image and UI picker for the industry-standard OLTP workload, useful for apples-to-apples comparisons across database engines.

The pgbench runner now uses the pgbench binary bundled in the PostgreSQL image, removing a version mismatch between the runner and the database under test.

Plugin Bench also now runs under the restricted Pod Security Standard, including OpenShift's restricted-v2 profile — no more needing to relax namespace security policy just to benchmark your clusters.

Benchmark duration validation was tightened so a mistyped timeout no longer silently truncates a run.

To learn more, visit the [Plugin Bench v0.4.0 release](https://github.com/openeverest/plugin-bench/releases/tag/v0.4.0).

<!-- release-key: openeverest/plugin-bench@v0.4.0 -->