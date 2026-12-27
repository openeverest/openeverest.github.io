---
title: "CloudNativePG Instances can now keep their data volumes on deletion"
date: 2026-12-26T17:30:13Z
draft: false
topics:
 - postgresql
 - cloudnativepg
 - releases
link: https://github.com/openeverest/provider-cloudnative-pg/releases/tag/v0.5.1
summary: CloudNativePG provider v0.5.1 adds storageReclaimPolicy — set Retain and an Instance's PGDATA, WAL, and tablespace volumes survive deletion, ready for a same-name re-create.
---

The CloudNativePG provider v0.5.1 adds the `storageReclaimPolicy` engine parameter, shown in the UI as **Data on deletion** under the storage class: `Delete` (the default, today's behavior) removes an Instance's data volumes on deletion, and `Retain` keeps the PGDATA, WAL, and tablespace volumes so an Instance with the same name and namespace can be re-created directly on them.

With `Retain`, deletion pauses the operator on the Cluster, releases the PVCs, deletes the Cluster, and waits for it. The re-created Instance then skips `initdb` and adopts the ownerless volumes instead, so the old data comes back as it was. Passwords and certificates are generated fresh — no Secrets need to be kept.

Existing Instances keep today's behavior: their volumes are removed on deletion as before. One new safeguard ships with it: if PVCs labelled for a Cluster already exist when the provider has to create one, it now refuses to adopt them unless that is provably safe — same PostgreSQL major, same volume layout, fully initialized, no foreign owner, no data source — and leaves the volumes untouched.

Worth knowing when using `Retain`:

- Keep `Retain` set on the re-created Instance, or its data is deleted with it.
- The Cluster no longer shows as a child of the Instance in resource trees, and a deletion finishes only after the database pods have stopped.
- Re-creating with fewer replicas removes the extra replicas' volumes.

To learn more, visit the [v0.5.1 release notes](https://github.com/openeverest/provider-cloudnative-pg/releases/tag/v0.5.1).

<!-- release-key: openeverest/provider-cloudnative-pg@v0.5.1 -->
