---
title: "Cassandra provider now supports point-in-time recovery"
date: 2026-12-10T12:14:51
draft: false
topics:
 - cassandra
 - backups
 - openeverest
 - releases
link: https://github.com/openeverest/provider-cassandra/releases/tag/v0.2.2
summary: The Cassandra provider adds Medusa-backed point-in-time recovery, moves new Instances to Cassandra 4.1.10 and 5.0.6 defaults, and now runs under OpenShift restricted-v2.
---

The OpenEverest Cassandra provider now supports point-in-time recovery (PITR), backed by Medusa. Commitlog archiving can be enabled from the Instance backup configuration, backup jobs advertise their PITR capability, and each Instance publishes a conservative recovery window in its status — so you always know exactly which moments you can restore to. Restores map to a fixed target timestamp (`recoveryTarget: latest` resolves once, at start), which means a running restore can't silently shift under you.

The provider has also moved to current upstream releases: k8ssandra-operator 1.35.0, cass-operator 1.33.2, and Medusa 0.32.0 in the version catalog. New Instances default to Cassandra 4.1.10 and 5.0.6, while existing Instances keep their 4.1.9/5.0.4 versions untouched.

Additionally, the provider now runs under OpenShift restricted-v2 and the restricted Pod Security Standard — so OpenShift tenants can deploy it without loosening their security constraints.

To learn more, see the [provider-cassandra v0.2.2 release notes](https://github.com/openeverest/provider-cassandra/releases/tag/v0.2.2).

<!-- release-key: openeverest/provider-cassandra@v0.2.2 -->