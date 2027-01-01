---
title: "OpenTelemetry, Prometheus, and VictoriaMetrics integrations now support OpenEverest 2"
date: 2026-12-31T17:38:38Z
draft: false
topics:
 - monitoring
 - extensions
 - releases
link: https://openeverest.io/docs/2.0/use/monitoring/
summary: The monitoring integrations move to OpenEverest 2's v1 APIs — with the version pairings to run on the GA core and on the last alpha.
---

OpenEverest 2 installs no monitoring stack of its own: monitoring integrations
connect your instances to the system you already run. Today's batch aligns
the OpenTelemetry, Prometheus, VictoriaMetrics and PMM integrations with the
OpenEverest 2 core:

- **OpenTelemetry integration.** v0.2.0 moved to the OpenEverest
  2.0.0-rc.1 modules and the `v1` APIs, and dropped its experimental warning.
  v0.3.0 is rebuilt for the 2.0.0 core.
- **Prometheus integration.** v0.3.0 follows the core API review for 2.0,
  and its docs now install into `openeverest-system` — the namespace of a
  fresh OpenEverest 2 install. v0.4.0 is rebuilt for the 2.0.0 core.
- **VictoriaMetrics integration.** v0.3.0 adopts the `v1` APIs;
  v0.4.0 is rebuilt for the 2.0.0 core.
- **PMM integration.** v0.3.0 marks 0.1.x as the line for OpenEverest
  2.0.0-alpha.2 — if you are still on that alpha, stay on 0.1.x.

Which versions to run depends on your core: on OpenEverest 2.0.0, take the
latest of each integration (0.3.0 for OpenTelemetry, 0.4.0 for Prometheus and
VictoriaMetrics). On 2.0.0-alpha.2, stay on the 0.1.x/0.2.x lines those
releases name — and note that 2.0.0-rc.1 and 2.0.0 itself need a fresh
cluster, so plan the integration upgrade together with the core's.

To learn more, visit the OpenEverest
[monitoring guide](https://openeverest.io/docs/2.0/use/monitoring/).

<!-- release-key: openeverest/monitoring-otel@v0.2.0 -->
<!-- release-key: openeverest/monitoring-otel@v0.3.0 -->
<!-- release-key: openeverest/monitoring-prometheus@v0.3.0 -->
<!-- release-key: openeverest/monitoring-prometheus@v0.4.0 -->
<!-- release-key: openeverest/monitoring-victoriametrics@v0.3.0 -->
<!-- release-key: openeverest/monitoring-victoriametrics@v0.4.0 -->
<!-- release-key: openeverest/monitoring-pmm@v0.3.0 -->
