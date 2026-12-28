---
title: "Valkey provider now deletes data volumes on Instance deletion unless Retain is set"
date: 2026-12-26T17:26:36Z
draft: false
topics:
 - valkey
 - releases
link: https://github.com/openeverest/provider-valkey/releases/tag/v0.3.1
summary: Valkey provider v0.3.1 adds storageReclaimPolicy — data volumes are now deleted on Instance deletion (a change for existing Instances), with Retain keeping them for same-name re-creation.
---

The Valkey provider v0.3.1 adds the `storageReclaimPolicy` engine parameter — **Data on deletion**, after the storage class in both topology forms: `Delete` removes an Instance's data volumes when it is deleted, `Retain` keeps them.

**This changes the default for existing Instances.** Until now, data PVCs were kept when an Instance was deleted — the ValkeyCluster default — including Instances that never set the new parameter. They are now deleted, and scaling in deletes the removed nodes' volumes too. Set `Retain` right after upgrading, on every Instance whose data must survive deletion. Volumes already left behind are not touched.

With `Retain`, an Instance re-created with the same name and layout starts on the kept data. No Secret of the old Instance is needed — the new one gets a fresh password and CA. The policy is written through to the Valkey cluster and every node before the deletion proceeds, so a change made just before deleting is not ignored; with `Delete`, the Instance stays until the volumes are actually gone.

To learn more, visit the [v0.3.1 release notes](https://github.com/openeverest/provider-valkey/releases/tag/v0.3.1).

<!-- release-key: openeverest/provider-valkey@v0.3.1 -->
