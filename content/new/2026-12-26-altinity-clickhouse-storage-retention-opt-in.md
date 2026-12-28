---
title: "Altinity ClickHouse data volume retention is now opt-in"
date: 2026-12-26T17:43:07Z
draft: false
topics:
 - clickhouse
 - altinity
 - releases
link: https://github.com/openeverest/provider-altinity-clickhouse/releases/tag/v0.6.2
summary: Altinity ClickHouse provider v0.6.2 adds storageReclaimPolicy — data volumes are now deleted with the Instance unless Retain is set, a breaking change for Instances relying on the old keep-by-default behavior.
---

The Altinity ClickHouse provider v0.6.2 gives every Instance an explicit `storageReclaimPolicy`: `Delete` (the new default) removes the data volumes when the Instance is deleted, and `Retain` keeps them so an Instance with the same name can be re-created on its data.

**This is a breaking change for existing Instances.** Until now, data volumes kept living on after an Instance was deleted. After the upgrade, an existing Instance that does not set `storageReclaimPolicy` has its ClickHouse and Keeper volumes deleted as soon as it is deleted — including volumes left over from earlier scale-downs, and whether the deletion is user-approved or not. Set `storageReclaimPolicy: Retain` on every Instance whose data must survive deletion. Unknown or unreadable values still keep the data.

What else changes with the new policy:

- Applying it to an existing Instance holds a maintenance action (a rolling restart), because the policy changes the ClickHouse and Keeper configuration.
- A replica removed after the policy is in effect has its volume deleted and is dropped from Keeper; one removed before that keeps its volume until the Instance is deleted.
- Keeper always follows the engine's policy.
- The presets do not set the field, so `clickhouse-production` Instances delete their volumes by default too.
- Re-creating an Instance on retained data works as before with `Retain`; keep it set on the new Instance if the data should survive the next deletion.

Volumes of already-deleted Instances are not touched, unless an Instance with the same name is created and later deleted without `Retain`.

To learn more, visit the [v0.6.2 release notes](https://github.com/openeverest/provider-altinity-clickhouse/releases/tag/v0.6.2).

<!-- release-key: openeverest/provider-altinity-clickhouse@v0.6.2 -->
