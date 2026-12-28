---
title: "Altinity ClickHouse provider adds replica table-loss detection and faster recovery from lost nodes"
date: 2026-12-24T14:27:54
draft: false
topics:
 - clickhouse
 - kubernetes
 - releases
link: https://github.com/openeverest/provider-altinity-clickhouse/releases/tag/v0.5.3
summary: The Altinity ClickHouse provider now reports replicas that lost their replicated tables as ReplicaLostTables and recovers the control plane and its volumes from lost nodes faster.
---

The Altinity ClickHouse provider for OpenEverest, version 0.5.3, now detects replicas that have lost their replicated tables. When this happens, the ClickHouse Instance is marked not Ready within a minute or two, with the reason `ReplicaLostTables` — while the Instance stays available, so the rest of the cluster keeps serving traffic. Previously, a replica in this state looked healthy even though its replicated tables were gone.

Two companion fixes round out the release, both aimed at recovery from lost nodes:

- The Helm chart now moves the provider and the operator off a lost node quickly, so the control plane running on a failed node is rescheduled instead of waiting for it to come back.
- The provider keeps the PersistentVolumes Kubernetes creates again, so a replica's data volumes survive volume re-creation rather than being deleted along with their Instance.

Upgrading from 0.5.2 needs no approval steps. If a replica already lost its tables before the upgrade, the Instance will report `ReplicaLostTables` shortly after; the repair procedure is described in the [production guide](https://github.com/openeverest/provider-altinity-clickhouse/blob/v0.5.3/docs/production.md#failures). Upgrades from older versions should also follow the 0.5.2 upgrade notes.

<!-- release-key: openeverest/provider-altinity-clickhouse@v0.5.3 -->
