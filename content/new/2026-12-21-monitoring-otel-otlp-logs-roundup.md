---
title: "OpenTelemetry monitoring adds provider log collection, sensitive-stream selection, and hardened deployments"
date: 2026-12-21T11:10:17Z
draft: false
topics:
 - openeverest
 - monitoring
 - kubernetes
 - releases
link: https://github.com/openeverest/monitoring-otel/releases/tag/v0.1.2
summary: The OpenTelemetry monitoring extension now ships provider log streams over OTLP alongside metrics, lets each destination opt in to sensitive log types, and runs on OpenShift and restricted Pod Security namespaces without custom security contexts.
---

The OpenTelemetry monitoring extension's v0.1.2 release rounds out the
day-one observability story — metrics and logs now travel the same path,
sensitive streams stay behind an explicit opt-in, and the collector runs on
locked-down clusters:

- **Provider log collection over OTLP.** The extension now consumes the
  optional logs signal from the provider monitoring contract, running one
  node log agent per destination scoped to its namespace and the matching
  provider pod selectors. Logs are forwarded over internal OTLP to the
  destination collector, so destination credentials never touch the node
  agents; file offsets persist across agent rollouts. Destinations support
  a separate `logsEndpoint`, `logsProtocol`, and `logsHeaders`, and a
  destination that rejects credentials stays marked failed until a later
  probe exports successfully — no silent gaps. Verified end-to-end with
  MariaDB server logs flowing through authenticated write routes into
  VictoriaLogs alongside metrics in VictoriaMetrics.
- **Sensitive log stream selection.** Each destination entry can select
  metrics, logs, or both. Streams that contain a sensitive log type —
  audit logs can carry statements and credentials — are skipped unless the
  entry explicitly accepts them, and skipped types are reported in the
  binding status. Defaults stay backward compatible: omit `signals` and
  you keep metrics and logs.
- **OpenShift restricted-v2 and restricted Pod Security support.** The
  collector and Target Allocator no longer pin fixed user and group IDs
  that OpenShift's `restricted-v2` security context rejects, and they now
  carry hardened security contexts — non-root, `RuntimeDefault` seccomp,
  no privilege escalation, all capabilities dropped — so the extension
  runs in enforced `restricted` namespaces without manual SCC grants.
  Custom collector images still need a numeric non-root `USER`.
- **Contract version stamping.** The chart now records the OpenEverest
  contract version it is built against, so the Extension Hub can offer
  releases that match your OpenEverest version.

This release also welcomes first-time contributor @recharte, who added the
contract version stamping.

To learn more, visit the
[release notes](https://github.com/openeverest/monitoring-otel/releases/tag/v0.1.2).

<!-- release-key: openeverest/monitoring-otel@v0.1.2 -->