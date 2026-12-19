---
title: "Percona Server for MongoDB provider introduces bidirectional volume scaling"
date: 2026-12-18T15:15:04Z
draft: false
topics:
 - mongodb
 - storage
 - backups
 - releases
link: https://github.com/openeverest/provider-percona-server-mongodb/releases/tag/v0.6.2
summary: Percona Server for MongoDB provider v0.6.2, on the PSMDB operator 1.24.0, adds volume grow-and-shrink, VPA recommendation exposure, more PBM backup settings, agent-friendly monitoring connections, and OpenShift restricted-v2 support.
---

The Percona Server for MongoDB provider v0.6.2 moves to the PSMDB operator 1.24.0 and surfaces what the new operator can do.

**Storage scales both ways.** Instance storage fields now support operator-managed volume expansion *and* shrink — including decreases from the edit UI — verified end to end with a 10Gi → 12Gi → 10Gi chain in which all PVCs were replaced while the seeded data survived.

**VPA recommendations are exposed.** The operator's Vertical Pod Autoscaler configuration is available through `spec.parameters.vpa` and the generated UI. The default is observation-only, with an explicit automatic mode and controlled values, so you can connect existing VPA infrastructure to provider-managed MongoDB workloads without two controllers writing pod resources.

**Backups gain the PBM settings the operator already supported.** `Backup.spec.parameters` now honors `type: external`, `compressionType`, `compressionLevel`, and the new `volumeSnapshotClass`; point-in-time recovery exposes `oplogSpanMin` and `oplogOnly` slicing controls. Backup and restore timestamps are mapped from the operator's real status rather than estimates, and backup retention is enforced correctly.

**Agents can watch Instances directly.** `mongod` declares native connections supported: while a monitoring class is bound, the provider keeps an Instance-owned `<instance>-monitor` Secret with only the operator's cluster-monitor user (the users Secret is never shared), publishes one connection endpoint per serving component — engine, hidden members, config server — and renders monitoring pod annotations into every replset so agents like Coroot or Datadog can discover Instances. TLS is published together with the CA whenever it is on.

The chart also runs on OpenShift's `restricted-v2` SCC and the Kubernetes restricted Pod Security Standard: the pinned `fsGroup`/`runAsUser` IDs are gone, the image user is used with seccomp `RuntimeDefault`, and backup/restore ownership works under restricted SCCs. First-time contributor @HamidKhan1001 fixed the backup/restore timestamp mapping — community contributions welcome.

To learn more, visit the [provider-percona-server-mongodb v0.6.2 release notes](https://github.com/openeverest/provider-percona-server-mongodb/releases/tag/v0.6.2).

<!-- release-key: openeverest/provider-percona-server-mongodb@v0.6.2 -->