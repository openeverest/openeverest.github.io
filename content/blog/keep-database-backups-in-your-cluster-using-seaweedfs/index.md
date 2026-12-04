---
title: "Keep Postgres backups in your cluster with SeaweedFS"
date: 2026-12-02T12:00:00
draft: false
image:
    url: cover.jpg
authors:
  - adityapimpalkar
tags:
  - blog
  - seaweedfs
  - postgresql
  - backups
  - kubernetes
  - provider
  - s3
summary: "I pointed a CloudNativePG Instance at a SeaweedFS S3 gateway on the same Kubernetes cluster, took a base backup, and restored it into a new Instance. Here is the wiring, the objects that landed in the bucket, and the timings."
toc: true
---

OpenEverest already backs databases up to S3, and in this post I'll show how - using the provider for SeaweedFS in OpenEverest to back up a database, all within OpenEverest.

One thing to get out of the way first: running your backup S3 in the same cluster as the database isn't a recommended backup setup. If the cluster is lost, the backups go with it. The safer pattern is a bucket outside the cluster. But that's a separate concern - the point here is that in-cluster S3 with OpenEverest is possible, and SeaweedFS makes it easy to demonstrate.

The usual setup is a bucket outside the cluster, owned by someone else. After MinIO closed its community path, I wanted to see whether SeaweedFS could serve as the S3 store. It can - here's how.

[`provider-seaweedfs`](https://github.com/openeverest/provider-seaweedfs) turns SeaweedFS into an OpenEverest `Instance`: master, volume servers, filer, and an S3 gateway, driven by the [seaweedfs-operator](https://github.com/seaweedfs/seaweedfs-operator). [`provider-cloudnative-pg`](https://github.com/openeverest/provider-cloudnative-pg) already writes PostgreSQL backups through the CNPG Barman Cloud plugin to any S3-compatible store.

I wired the two together on a local cluster. SeaweedFS was only the object store. Postgres kept its own backup format, WAL archive, and restore path.

## What came out of it

<div class="swb-chart">
  <details class="swb-row">
    <summary><span class="swb-label">SeaweedFS Instance Ready</span><span class="swb-track"><span class="swb-bar swb-sea" style="width:100%"></span></span><span class="swb-val">135 s</span></summary>
    <p class="swb-note">Created <code>2026-12-01T16:06:47Z</code>, <code>Ready=True</code> at <code>16:09:02Z</code>. <code>status.phase</code> was <code>Provisioned</code>.</p>
  </details>
  <details class="swb-row">
    <summary><span class="swb-label">Postgres Ready</span><span class="swb-track"><span class="swb-bar swb-pg" style="width:79%"></span></span><span class="swb-val">106 s</span></summary>
    <p class="swb-note"><code>BackupConfigured</code> at <code>16:19:49Z</code>. <code>Ready</code> at <code>16:21:35Z</code>. One replica, PostgreSQL 18.7, WAL archiving already on.</p>
  </details>
  <details class="swb-row">
    <summary><span class="swb-label">On-demand base backup</span><span class="swb-track"><span class="swb-bar swb-s3" style="width:7%"></span></span><span class="swb-val">9 s</span></summary>
    <p class="swb-note"><code>app-db-1gib</code>: <code>startedAt</code> <code>2026-12-02T11:52:59Z</code>, <code>completedAt</code> <code>11:53:08Z</code>, <code>state: Succeeded</code>. <code>data.tar</code> is 1,150,586,880 bytes (1.1 GiB). A 5-second poll reported Succeeded about 30 seconds after <code>kubectl apply</code>.</p>
  </details>
  <details class="swb-row">
    <summary><span class="swb-label">Restore into a new Instance</span><span class="swb-track"><span class="swb-bar swb-rs" style="width:53%"></span></span><span class="swb-val">72 s</span></summary>
    <p class="swb-note">From apply at <code>16:23:07Z</code> to <code>Ready</code> observed at <code>16:24:19Z</code>. All 3 rows came back. The source table had already been dropped.</p>
  </details>
  <div class="swb-legend">
    <span><i class="swb-sea"></i>SeaweedFS</span>
    <span><i class="swb-pg"></i>PostgreSQL</span>
    <span><i class="swb-s3"></i>Barman backup</span>
    <span><i class="swb-rs"></i>Restore</span>
  </div>
</div>

The sized base backup is two objects under its `base/` prefix: `data.tar` at **1,150,586,880 bytes (1.1 GiB)** and `backup.info` at **1,441 bytes**. The table behind it is 1,024 rows of 1 MiB random `bytea` (1,024 MB of payload, 1,064 MB on disk with Postgres overhead).

`provider-seaweedfs` is still an MVP. These numbers are one run on local k3d disks.

## The setup

<div class="swb-table">
<table>
  <tbody>
    <tr><td>Kubernetes</td><td>k3d, 4 nodes (1 server + 3 agents), <code>v1.37.2+k3s1</code>. Each node reported 8 CPU and about 12 GiB.</td></tr>
    <tr><td>Namespace</td><td><code>blog-demo</code>. Both providers were already installed in <code>everest-system</code>.</td></tr>
    <tr><td>SeaweedFS</td><td><code>provider-seaweedfs</code> chart 0.3.1, SeaweedFS <code>4.54</code> (<code>chrislusf/seaweedfs:4.54</code>)</td></tr>
    <tr><td>PostgreSQL</td><td><code>provider-cloudnative-pg</code> chart 0.4.3, PostgreSQL <code>18.7</code>, BackupClass <code>cnpg-barman-plugin</code></td></tr>
    <tr><td>Disk</td><td><code>local-path</code> (the k3d default). <code>allowVolumeExpansion</code> is false on that class.</td></tr>
  </tbody>
</table>
</div>

This is where the pods landed. k3d does not dedicate these CPUs; the picture is placement, not capacity.

<div class="swb-topo">
  <div class="swb-pool">
    <div class="swb-pool-title">k3d-everest-dev <span>4 nodes</span></div>
    <div class="swb-nodes">
      <div class="swb-node">
        <b>server-0</b>
        <span class="swb-pod swb-master">master-0</span>
        <span class="swb-pod swb-filer">filer-1</span>
        <span class="swb-pod swb-pg">app-db-restored-1</span>
      </div>
      <div class="swb-node">
        <b>agent-0</b>
        <span class="swb-pod swb-vol">volume-0</span>
      </div>
      <div class="swb-node">
        <b>agent-1</b>
        <span class="swb-pod swb-s3">s3</span>
      </div>
      <div class="swb-node">
        <b>agent-2</b>
        <span class="swb-pod swb-filer">filer-0</span>
        <span class="swb-pod swb-pg">app-db-1</span>
      </div>
    </div>
  </div>
  <div class="swb-topo-notes">
    <span><i class="swb-pod swb-master"></i>SeaweedFS master</span>
    <span><i class="swb-pod swb-vol"></i>volume server, 10 GiB</span>
    <span><i class="swb-pod swb-filer"></i>filer, 1 GiB each</span>
    <span><i class="swb-pod swb-s3"></i>S3 gateway</span>
    <span><i class="swb-pod swb-pg"></i>PostgreSQL, 5 GiB</span>
  </div>
</div>

## Who talks to whom

OpenEverest core stores an `Instance`. It does not know what SeaweedFS or PostgreSQL is. Each provider turns that `Instance` into the custom resource its operator already understands.

For this test the data path is the bottom row. Barman, running as the CNPG Barman Cloud plugin, speaks S3 to the SeaweedFS gateway. The gateway stores objects through the filer and the volume servers. Restore reads the same bucket back into a new Postgres `Instance`.

<div class="swb-flow not-prose" role="img" aria-label="Two rows. Top: the seaweed-backups Instance is reconciled by provider-seaweedfs into a Seaweed custom resource, which seaweedfs-operator turns into SeaweedFS with an S3 gateway and the bucket pg-backups. Bottom: the app-db Instance is reconciled by provider-cloudnative-pg into a CloudNativePG Cluster and ObjectStore, and Barman Cloud writes WAL and base backups to the SeaweedFS S3 gateway over HTTPS.">
<div class="swb-flow-grid">
<div class="swb-fh" style="--r:1;--c:1">Storage</div>
<div class="swb-fc swb-fc-sea" style="--r:2;--c:1"><b>Instance</b><span>seaweed-backups</span></div>
<div class="swb-fa" style="--r:2;--c:2"><i></i><span>reconciles</span></div>
<div class="swb-fc swb-fc-prov" style="--r:2;--c:3"><b>provider-seaweedfs</b><span>OpenEverest provider</span></div>
<div class="swb-fa" style="--r:2;--c:4"><i></i><span>creates</span></div>
<div class="swb-fc swb-fc-prov" style="--r:2;--c:5"><b>Seaweed resource</b><span>custom resource</span></div>
<div class="swb-fa" style="--r:2;--c:6"><i></i><span>seaweedfs-operator</span></div>
<div class="swb-fh" style="--r:3;--c:1">Database</div>
<div class="swb-fc swb-fc-pg" style="--r:4;--c:1"><b>Instance</b><span>app-db, PostgreSQL</span></div>
<div class="swb-fa" style="--r:4;--c:2"><i></i><span>reconciles</span></div>
<div class="swb-fc swb-fc-prov" style="--r:4;--c:3"><b>provider-cloudnative-pg</b><span>OpenEverest provider</span></div>
<div class="swb-fa" style="--r:4;--c:4"><i></i><span>creates</span></div>
<div class="swb-fc swb-fc-barman" style="--r:4;--c:5"><b>Cluster + ObjectStore</b><span>Barman Cloud plugin</span></div>
<div class="swb-fa" style="--r:4;--c:6"><i></i><span>S3 over HTTPS</span></div>
<div class="swb-fc swb-fc-store" style="--r:2 / span 3;--c:7"><b>SeaweedFS</b><span>master &middot; volume &middot; filer &times; 2</span><em>S3 gateway :8334</em><span>bucket <code>pg-backups</code></span><span class="swb-store-note">WAL + base backups land here. Restore reads them back.</span></div>
</div>
</div>

From the Postgres Instance, `provider-cloudnative-pg` generates an `ObjectStore` resource (here `app-db-seaweed-s3-ef892b52`). It holds the bucket address and credentials that Barman uses. You don't write it yourself. Each Postgres Instance can use only one backup storage.

## 1. A SeaweedFS Instance as the bucket

The HA preset in the chart is 3 masters, 2 volumes, 2 filers. This run used a smaller layout that still keeps two filers. The filer holds the metadata for every object, and the S3 gateway cannot serve a request without it. SeaweedFS 4.48 and newer can run more than one filer; 4.54 is what the provider defaulted to on this cluster.

```yaml
apiVersion: core.openeverest.io/v1alpha1
kind: Instance
metadata:
  name: seaweed-backups
  namespace: blog-demo
spec:
  providerRef:
    name: provider-seaweedfs
  version: "4.54"
  components:
    master:
      type: seaweedfs
      replicas: 1
      resources:
        requests: { cpu: 100m, memory: 128Mi }
        limits:   { cpu: "1",  memory: 512Mi }
    volume:
      type: seaweedfs
      replicas: 1
      resources:
        requests: { cpu: 100m, memory: 256Mi }
        limits:   { cpu: "1",  memory: 1Gi }
      storage:
        size: 10Gi
    filer:
      type: seaweedfs
      replicas: 2
      resources:
        requests: { cpu: 100m, memory: 128Mi }
        limits:   { cpu: "1",  memory: 512Mi }
      storage:
        size: 1Gi
    s3:
      type: seaweedfs
      replicas: 1
      resources:
        requests: { cpu: 100m, memory: 128Mi }
        limits:   { cpu: "1",  memory: 512Mi }
```

Five pods came up: `master-0`, `volume-0`, `filer-0`, `filer-1`, and one S3 Deployment pod. The image pull of `chrislusf/seaweedfs:4.54` (272,632,533 bytes) dominated the wait on the nodes that did not have it yet. The `Ready` condition flipped **135 seconds** after create.

`status.phase` stayed `Provisioned`. A wait on `jsonpath={.status.phase}=Ready` does not succeed. Wait on the `Ready` condition.

### What the connection Secret actually contains

On Ready the provider writes Secret `seaweed-backups-conn`. The keys I used:

<div class="swb-table">
<table>
  <thead><tr><th>Key</th><th>Value in this run</th></tr></thead>
  <tbody>
    <tr><td><code>endpointURL</code></td><td><code>https://seaweed-backups-s3.blog-demo.svc:8334</code></td></tr>
    <tr><td><code>host</code> / <code>port</code></td><td><code>seaweed-backups-s3.blog-demo.svc</code> / <code>8334</code></td></tr>
    <tr><td><code>region</code></td><td><code>us-east-1</code></td></tr>
    <tr><td><code>forcePathStyle</code></td><td><code>true</code></td></tr>
    <tr><td><code>verifyTLS</code></td><td><code>false</code> (the certificate is the one the provider generated)</td></tr>
    <tr><td><code>ca.crt</code></td><td>CA for that certificate. Subject <code>CN=seaweed-backups S3 CA</code>, issued by the provider.</td></tr>
    <tr><td><code>AWS_ACCESS_KEY_ID</code></td><td>generated admin access key, also published as <code>username</code></td></tr>
    <tr><td><code>AWS_SECRET_ACCESS_KEY</code></td><td>generated admin secret, also published as <code>password</code></td></tr>
  </tbody>
</table>
</div>

S3 authentication is on from the first boot. Anonymous requests are denied. The same Secret is a valid credential source for a `BackupStorage` in the same namespace, because that API reads `AWS_ACCESS_KEY_ID` and `AWS_SECRET_ACCESS_KEY`.

Two more Secrets showed up beside it: `seaweed-backups-s3-https` (the gateway certificate) and `seaweed-backups-s3-ca`.

### The bucket

Barman does not create the bucket. I ran `aws s3 mb` from a pod, with `AWS_CA_BUNDLE` pointed at `ca.crt` from the connection Secret:

```text
make_bucket: pg-backups
2026-12-01 16:12:16 pg-backups
```

That was the only object-store call I made by hand. Everything after it was an OpenEverest `Backup` or a new `Instance`.

We also support bucket creation through [plugin-user-management](https://github.com/openeverest/plugin-user-management).

## 2. BackupStorage, and the TLS rule that matters

```yaml
apiVersion: backup.openeverest.io/v1alpha1
kind: BackupStorage
metadata:
  name: seaweed-s3
  namespace: blog-demo
spec:
  backupStorageClassRef:
    name: s3
  location:
    objectStore:
      bucket: pg-backups
  parameters:
    region: us-east-1
    endpointURL: https://seaweed-backups-s3.blog-demo.svc:8334
    forcePathStyle: true
  authentication:
    mode: AccessKey
    credentialsSecretRef:
      name: seaweed-backups-conn
  tls:
    ca:
      secretKeyRef:
        name: seaweed-backups-conn
        key: ca.crt
```

`forcePathStyle: true` matches what the SeaweedFS connection Secret publishes. The endpoint is the in-cluster Service DNS, so Postgres and Barman never leave the cluster.

**Use `ca.crt`. Don't turn verification off.** The SeaweedFS S3 gateway uses HTTPS with a certificate the provider generated. Postgres's backup tool (Barman) checks that certificate against a CA, and it cannot be told to skip the check.

I tested the shortcut to make sure. I created a second BackupStorage with `tls.insecureSkipVerify: true`. The storage itself was accepted, but a Postgres Instance that used it was rejected:

```text
BackupConfigured=False
reason=BackupStorageIncompatible
TLSOptionUnsupported: BackupClass "cnpg-barman-plugin" does not support
tls.insecureSkipVerify on BackupStorageClass "s3"
```

So the working setup is the one above: point `tls.ca` at `ca.crt` from the connection Secret. The `verifyTLS: false` value in that Secret is only for clients that can skip the check. Barman is not one of them.

## 3. Postgres, with the archive pointed at that bucket

```yaml
apiVersion: core.openeverest.io/v1alpha1
kind: Instance
metadata:
  name: app-db
  namespace: blog-demo
spec:
  providerRef:
    name: provider-cloudnative-pg
  version: "18.7"
  components:
    engine:
      type: postgresql
      replicas: 1
      resources:
        requests: { cpu: 100m, memory: 256Mi }
        limits:   { cpu: "1",  memory: 1Gi }
      storage:
        size: 5Gi
  backup:
    enabled: true
    classRef:
      name: cnpg-barman-plugin
    storages:
      - storageRef:
          name: seaweed-s3
        pitr:
          enabled: true
        schedules:
          - name: hourly
            enabled: true
            cron: "0 * * * *"
            retention:
              type: time
              duration: 7d
```

One replica, on purpose. This test is about the object store, and a single primary makes "the table is gone" unambiguous later. The hourly schedule is configured with time retention, which is the retention Barman understands. I did not wait around for that schedule to fire. The backup below is on demand.

`BackupConfigured` became `True` at `16:19:49Z` with the message `Backup configuration applied to engine`. `Ready` followed at `16:21:35Z`. The CloudNativePG `Cluster` then reported `Cluster in healthy state` and `ContinuousArchiving=True`.

### Postgres was already saving its log to SeaweedFS

Postgres writes every change to a log called the WAL (write-ahead log). Barman copies finished WAL files to the bucket as they fill up. This happens as soon as the Instance is Ready, before any backup is taken.

To check, I created a table `blog_demo`, inserted three rows, and forced Postgres to close its current WAL file.

```text
 id | note                                          | created_at
----+-----------------------------------------------+-------------------------------
  1 | seaweed holds our backups                     | 2026-12-01 16:21:58.411538+00
  2 | barman wrote this WAL somewhere               | 2026-12-01 16:21:58.411538+00
  3 | if this survives restore, Seaweed did its job | 2026-12-01 16:21:58.411538+00
```

Then I asked Postgres how many WAL files it had archived (`pg_stat_archiver`):

```text
 archived_count | last_archived_wal        | last_archived_time            | failed_count
----------------+--------------------------+-------------------------------+-------------
              2 | 000000010000000000000002 | 2026-12-01 16:21:58.902123+00 |            0
```

Two WAL files were already in SeaweedFS and none had failed (`failed_count = 0`), all before I took a backup. The base backup in the next sections is a full copy of the data. The WAL files are what let you restore to a point in time after that copy.

## 4. A 1 GiB payload, then the base backup

The three-row table is enough to prove a restore copied the right tuples. It is a bad picture of what Barman actually uploads. I loaded a sized table next to it: 1,024 rows, each 1 MiB of random bytes.

`gen_random_bytes` on this server rejects a length above 1,024, so each row is 1,024 chunks of 1,024 bytes concatenated. The insert finished in **8.5 seconds**. `pg_total_relation_size('payload')` was **1,064 MB** for **1,024 MB** of payload. A `CHECKPOINT` and `pg_switch_wal()` followed. `pg_stat_archiver` then reported `archived_count = 45` and `failed_count = 0`.

```yaml
apiVersion: backup.openeverest.io/v1alpha1
kind: Backup
metadata:
  name: app-db-1gib
  namespace: blog-demo
spec:
  origin:
    type: Instance
    instanceRef:
      name: app-db
  classRef:
    name: cnpg-barman-plugin
  storageRef:
    name: seaweed-s3
  deletionPolicy: Retain
```

Status when it finished:

```yaml
state: Succeeded
startedAt: "2026-12-02T11:52:59Z"
completedAt: "2026-12-02T11:53:08Z"
message: backupId=20261202T115259 lsn=0/60000028..0/60000120 wal=000000010000000000000060..000000010000000000000060
path: backups/blog-demo/app-db/c72a6e67-a640-4341-b44b-3a5f120c34e2/seaweed-s3
executionMode: ProviderManaged
```

Nine seconds, start to complete. `path` is the prefix inside the bucket, and `c72a6e67-a640-4341-b44b-3a5f120c34e2` is the Postgres Instance UID. The provider documents this layout: each Instance writes under `<prefix>/backups/<namespace>/<instance>/<uid>/<storage>/`, so two databases can share a bucket and still have separate retention.

`operatorBackupRef` pointed at a CloudNativePG `Backup` of the same name (`postgresql.cnpg.io`). OpenEverest did not copy bytes itself. It asked the operator, and the operator asked Barman.

The base-backup prefix, listed with the same CA, is two objects:

<div class="swb-chart">
  <details class="swb-row">
    <summary><span class="swb-label">base/20261202T115259/data.tar</span><span class="swb-track"><span class="swb-bar swb-s3" style="width:100%"></span></span><span class="swb-val">1.1 GiB</span></summary>
    <p class="swb-note">1,150,586,880 bytes. The base backup Barman restores from. The payload table is 1,024 MB of random bytes; the tar is larger because it is a copy of the data directory, not just that table.</p>
  </details>
  <details class="swb-row">
    <summary><span class="swb-label">base/20261202T115259/backup.info</span><span class="swb-track"><span class="swb-bar swb-sea" style="width:0.4%"></span></span><span class="swb-val">1.4 KiB</span></summary>
    <p class="swb-note">1,441 bytes. Barman's description of the backup. Restore reads this to find <code>data.tar</code>.</p>
  </details>
</div>

`aws s3 ls --summarize` on that prefix reported `Total Objects: 2` and `Total Size: 1150588321`. The WAL files live under `wals/` in the same Instance prefix, next to `base/`.

This is a Barman backup of Postgres sitting in SeaweedFS. It is a different feature from SeaweedFS's own filer-metadata backup (`SeaweedBackup` / `dataMirror`), which snapshots the object store itself and is not what ran here.

## 5. Drop the table, restore somewhere else

This restore is the earlier backup, `app-db-before-drop`, taken when the database was the three rows. The 1.1 GiB backup above is a later run and was not the source of this restore.

On the original primary:

```text
DROP TABLE blog_demo;
Did not find any tables named "blog_demo".
```

The new Instance bootstraps from that Backup and keeps using the same bucket afterwards, which is what the provider's restore example does. `dataSource` is bootstrap-only.

```yaml
apiVersion: core.openeverest.io/v1alpha1
kind: Instance
metadata:
  name: app-db-restored
  namespace: blog-demo
spec:
  providerRef:
    name: provider-cloudnative-pg
  version: "18.7"
  dataSource:
    type: Backup
    backup:
      backupRef:
        name: app-db-before-drop
  components:
    engine:
      type: postgresql
      replicas: 1
      resources:
        requests: { cpu: 100m, memory: 256Mi }
        limits:   { cpu: "1",  memory: 1Gi }
      storage:
        size: 5Gi
  backup:
    enabled: true
    classRef:
      name: cnpg-barman-plugin
    storages:
      - storageRef:
          name: seaweed-s3
        pitr:
          enabled: true
```

What the `Ready` condition said while it came up. Time zero is the `kubectl apply` at 16:23:07Z:

<div class="swb-tl not-prose">
<div class="swb-tl-bar" role="img" aria-label="Restore took 72 seconds: 10 seconds restoring, 52 seconds creating the primary, 10 seconds waiting for instances.">
<span class="swb-tl-seg swb-tl-a" style="flex:10">10 s</span>
<span class="swb-tl-seg swb-tl-b" style="flex:52">52 s</span>
<span class="swb-tl-seg swb-tl-c" style="flex:10">10 s</span>
</div>
<div class="swb-tl-scale"><span>0 s</span><span>72 s</span></div>
<ol class="swb-tl-list">
<li class="swb-tl-a"><span class="swb-tl-dot"></span><div class="swb-tl-head"><b>Restoring the backup</b><span>+0 s &middot; 16:23:07Z</span></div><p class="swb-tl-msg">Restore "app-db-restored-datasource" in progress (state="")</p><p class="swb-tl-meta"><code>phase=Pending</code></p></li>
<li class="swb-tl-b"><span class="swb-tl-dot"></span><div class="swb-tl-head"><b>Starting the primary</b><span>+10 s &middot; 16:23:17Z</span></div><p class="swb-tl-msg">Creating primary instance app-db-restored-1</p><p class="swb-tl-meta"><code>phase=Pending</code> &middot; longest step, about 52 s</p></li>
<li class="swb-tl-c"><span class="swb-tl-dot"></span><div class="swb-tl-head"><b>Waiting for the instance</b><span>+62 s &middot; 16:24:09Z</span></div><p class="swb-tl-msg">Some instances are not yet active. Please wait.</p><p class="swb-tl-meta"><code>phase=Pending</code></p></li>
<li class="swb-tl-d"><span class="swb-tl-dot"></span><div class="swb-tl-head"><b>Ready</b><span>+72 s &middot; 16:24:19Z</span></div><p class="swb-tl-msg">The instance is ready. Cluster: healthy, ContinuousArchiving=True.</p><p class="swb-tl-meta"><code>phase=Provisioned</code> &middot; <code>Ready=True</code></p></li>
</ol>
</div>

The restored primary, database `app`:

```text
 id | note                                          | created_at
----+-----------------------------------------------+-------------------------------
  1 | seaweed holds our backups                     | 2026-12-01 16:21:58.411538+00
  2 | barman wrote this WAL somewhere               | 2026-12-01 16:21:58.411538+00
  3 | if this survives restore, Seaweed did its job | 2026-12-01 16:21:58.411538+00
```

Same `created_at` as the insert, down to the microsecond. The original Instance still had no `blog_demo` table, so those rows were not read from it. They were read out of `pg-backups` on SeaweedFS.

I restored to the backup id, which is a full base backup plus the WAL required to make it consistent. I did not pick a later point in time, even though `pitr.enabled` is set on both Instances.

## If you set this up

1. Create the bucket with the admin keys from `<seaweed>-conn` before any `BackupStorage` references it. Barman will not create it for you.
2. Point `endpointURL` at `https://<instance>-s3.<namespace>.svc:8334`, set `forcePathStyle: true`.
3. Put `ca.crt` from that same Secret on `spec.tls.ca`. `tls.insecureSkipVerify: true` is rejected as soon as a CNPG Instance references the storage.
4. Use time retention (`7d` here). The CNPG provider rejects count retention for this BackupClass; Barman's recovery window is a duration, and it applies to the whole archive for that cluster, including on-demand backups and WAL.
5. Keep the restored Instance on the same BackupStorage if you want WAL archiving to continue after the restore. That is what `app-db-restored` does.
6. Do not point a SeaweedFS Instance's own backup configuration at its own S3 Service. `provider-seaweedfs` rejects that endpoint (`BackupConfigured=StorageIsSelf`), because mirroring the filer into a bucket inside the same cluster loops. SeaweedFS as the target for *another* engine is the path this post ran.
7. Wait on the `Ready` condition. `status.phase` reads `Provisioned` when the Instance is usable.

## What one local run does not say

- The provider is still MVP, and this was one k3d cluster with `local-path` volumes. Losing the node that holds `volume-0` takes the only copy of the bucket with it.
- The sized backup is one 1.1 GiB `data.tar` of a 1 GiB payload, measured once. Nothing here is a throughput result.
- The hourly schedule has fired since the Instance was created (`app-db-hourly-*` Backups in `Succeeded`). I did not watch a retention pass delete anything. What `7d` removes is what the provider documents: Barman's recovery window for that cluster's archive.
- SeaweedFS's own backup and restore (filer metadata snapshots and `dataMirror`) did not run. A backup *of* the object store is a different test.
- `pitr.enabled: true` turned WAL archiving on. I restored the backup id, not an arbitrary timestamp.


To get involved with OpenEverest yourself:

<div style="display:flex;gap:12px;margin-top:24px;flex-wrap:wrap;">
  <a href="https://cloud-native.slack.com/archives/C09RRGZL2UX" target="_blank" rel="noopener noreferrer" style="display:inline-flex;align-items:center;gap:8px;background-color:#4A154B;color:#fff;text-decoration:none;padding:10px 20px;border-radius:6px;font-weight:600;font-size:15px;">
    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 122.8 122.8"><path d="M25.8 77.6c0 7.1-5.8 12.9-12.9 12.9S0 84.7 0 77.6s5.8-12.9 12.9-12.9h12.9v12.9zm6.5 0c0-7.1 5.8-12.9 12.9-12.9s12.9 5.8 12.9 12.9v32.3c0 7.1-5.8 12.9-12.9 12.9s-12.9-5.8-12.9-12.9V77.6z" fill="#e01e5a"/><path d="M45.2 25.8c-7.1 0-12.9-5.8-12.9-12.9S38.1 0 45.2 0s12.9 5.8 12.9 12.9v12.9H45.2zm0 6.5c7.1 0 12.9 5.8 12.9 12.9s-5.8 12.9-12.9 12.9H12.9C5.8 58.1 0 52.3 0 45.2s5.8-12.9 12.9-12.9h32.3z" fill="#36c5f0"/><path d="M97 45.2c0-7.1 5.8-12.9 12.9-12.9s12.9 5.8 12.9 12.9-5.8 12.9-12.9 12.9H97V45.2zm-6.5 0c0 7.1-5.8 12.9-12.9 12.9s-12.9-5.8-12.9-12.9V12.9C64.7 5.8 70.5 0 77.6 0s12.9 5.8 12.9 12.9v32.3z" fill="#2eb67d"/><path d="M77.6 97c7.1 0 12.9 5.8 12.9 12.9s-5.8 12.9-12.9 12.9-12.9-5.8-12.9-12.9V97h12.9zm0-6.5c-7.1 0-12.9-5.8-12.9-12.9s5.8-12.9 12.9-12.9h32.3c7.1 0 12.9 5.8 12.9 12.9s-5.8 12.9-12.9 12.9H77.6z" fill="#ecb22e"/></svg>
    Join Slack
  </a>
  <a href="https://github.com/openeverest/openeverest" target="_blank" rel="noopener noreferrer" style="display:inline-flex;align-items:center;gap:8px;background-color:#24292f;color:#fff;text-decoration:none;padding:10px 20px;border-radius:6px;font-weight:600;font-size:15px;">
    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 16 16" fill="#fff"><path d="M8 .25a7.75 7.75 0 1 0 0 15.5A7.75 7.75 0 0 0 8 .25zm0 1.5a6.25 6.25 0 0 1 1.97 12.18c-.31.06-.42-.13-.42-.3v-1.05c0-.36-.01-1.02-.49-1.4 1.62-.18 2.5-.88 2.5-2.57 0-.57-.2-1.1-.53-1.49.05-.14.23-.7-.05-1.47 0 0-.44-.14-1.44.54a5.02 5.02 0 0 0-2.62 0C5.93 6.6 5.49 6.74 5.49 6.74c-.28.77-.1 1.33-.05 1.47-.33.39-.53.92-.53 1.49 0 1.69.88 2.39 2.5 2.57-.31.27-.43.67-.47 1.04-.42.19-1.5.52-2.16-.62 0 0-.39-.71-1.13-.76 0 0-.72-.01-.05.45 0 0 .48.23.82 1.08 0 0 .43 1.32 2.49.87v.75c0 .17-.11.36-.42.3A6.25 6.25 0 0 1 8 1.75z"/></svg>
    Star the Repo
  </a>
</div>


<style>
.swb-chart,.swb-tl,.swb-topo,.swb-flow,.swb-table{margin:1.5rem 0;}
.swb-table{overflow-x:auto;border:1px solid rgba(127,127,127,.25);border-radius:12px;}
.swb-table table{width:100%;border-collapse:collapse;font-size:14px;margin:0;}
.swb-table th,.swb-table td{padding:9px 14px;text-align:left;border-bottom:1px solid rgba(127,127,127,.18);vertical-align:top;}
.swb-table tr:last-child td{border-bottom:0;}
.swb-table th{background:rgba(127,127,127,.06);font-weight:600;}
.swb-table td:first-child{color:#374151;white-space:nowrap;}
.swb-flow{border:1px solid rgba(127,127,127,.25);border-radius:12px;padding:16px 18px;background:#fff;}
.swb-flow-grid{display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,1.15fr) auto minmax(0,1.15fr) auto minmax(0,1.3fr);grid-template-rows:auto auto auto auto;align-items:center;row-gap:6px;}
.swb-fh{grid-row:var(--r);grid-column:1 / -2;font-size:11px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:#6b7280;margin-top:4px;}
.swb-fc,.swb-fa{grid-row:var(--r);grid-column:var(--c);}
.swb-fc{display:flex;flex-direction:column;gap:2px;padding:10px 12px;border:1.5px solid #d1d5db;border-radius:10px;background:#f9fafb;text-align:center;min-height:56px;justify-content:center;}
.swb-fc b{font-size:14px;color:#111827;}
.swb-fc span{font-size:12px;color:#6b7280;}
.swb-fc-sea{background:#e8f7f0;border-color:#0aa66e;}
.swb-fc-pg{background:#e8f2ff;border-color:#1a8cff;}
.swb-fc-barman{background:#fff7ed;border-color:#fdba74;}
.swb-fc-store{align-self:stretch;background:#eef6f1;border:2px solid #3f6b4d;gap:6px;}
.swb-fc-store b{font-size:15px;color:#14532d;}
.swb-fc-store span,.swb-fc-store em{color:#166534;}
.swb-fc-store em{font-style:normal;font-size:13px;font-weight:700;}
.swb-store-note{margin-top:4px;padding-top:8px;border-top:1px dashed rgba(63,107,77,.4);font-size:11px;}
.swb-fa{display:flex;flex-direction:column;align-items:center;gap:2px;padding:0 8px;min-width:54px;}
.swb-fa i{display:block;width:100%;min-width:34px;height:2px;background:#6b7280;position:relative;}
.swb-fa i::after{content:"";position:absolute;right:-1px;top:-4px;border-left:8px solid #6b7280;border-top:5px solid transparent;border-bottom:5px solid transparent;}
.swb-fa span{font-size:10.5px;line-height:1.2;text-align:center;color:#6b7280;max-width:84px;}
@media (max-width:760px){
  .swb-flow-grid{display:flex;flex-direction:column;align-items:stretch;gap:6px;}
  .swb-fa{flex-direction:row;justify-content:center;padding:0;}
  .swb-fa i{width:2px;min-width:0;height:18px;}
  .swb-fa i::after{right:-4px;top:auto;bottom:-1px;border-top:8px solid #6b7280;border-left:5px solid transparent;border-right:5px solid transparent;border-bottom:0;}
  .swb-fa span{max-width:none;margin-left:8px;}
}
.swb-chart,.swb-topo,.swb-tl{border:1px solid rgba(127,127,127,.25);border-radius:12px;padding:14px 18px;}
.swb-tl{--a:#6b5a3f;--b:#1a8cff;--c:#c2410c;--d:#0aa66e;}
.swb-tl-bar{display:flex;height:30px;border-radius:8px;overflow:hidden;gap:2px;}
.swb-tl-seg{display:flex;align-items:center;justify-content:center;color:#fff;font-size:12px;font-weight:700;min-width:0;}
.swb-tl-seg.swb-tl-a{background:var(--a);}
.swb-tl-seg.swb-tl-b{background:var(--b);}
.swb-tl-seg.swb-tl-c{background:var(--c);}
.swb-tl-scale{display:flex;justify-content:space-between;margin:4px 0 14px;font-size:12px;color:#6b7280;}
.swb-tl-list{list-style:none;margin:0;padding:0;}
.swb-tl-list li{position:relative;margin:0;padding:0 0 16px 28px;}
.swb-tl-list li:last-child{padding-bottom:0;}
.swb-tl-list li::before{content:"";position:absolute;left:6px;top:14px;bottom:-2px;width:2px;background:rgba(127,127,127,.3);}
.swb-tl-list li:last-child::before{display:none;}
.swb-tl-dot{position:absolute;left:0;top:3px;width:14px;height:14px;border-radius:50%;background:#9ca3af;box-shadow:0 0 0 3px #fff;}
.swb-tl-list li.swb-tl-a .swb-tl-dot{background:var(--a);}
.swb-tl-list li.swb-tl-b .swb-tl-dot{background:var(--b);}
.swb-tl-list li.swb-tl-c .swb-tl-dot{background:var(--c);}
.swb-tl-list li.swb-tl-d .swb-tl-dot{background:var(--d);}
.swb-tl-head{display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;font-size:15px;}
.swb-tl-head span{font-size:13px;color:#6b7280;font-variant-numeric:tabular-nums;}
.swb-tl-msg{margin:4px 0 2px;padding:6px 10px;font-size:13px;background:rgba(127,127,127,.07);border-radius:6px;color:#374151;}
.swb-tl-list li.swb-tl-d .swb-tl-msg{background:#e8f7f0;color:#065f46;}
.swb-tl-meta{margin:2px 0 0;font-size:12px;color:#6b7280;}
.swb-row{border-radius:8px;}
.swb-row>summary{display:flex;align-items:center;gap:12px;padding:7px 6px;font-size:14px;cursor:pointer;list-style:none;}
.swb-row>summary::-webkit-details-marker{display:none;}
.swb-row>summary::before{content:"▸";flex:0 0 10px;color:#9ca3af;}
.swb-row[open]>summary::before{transform:rotate(90deg);display:inline-block;}
.swb-row>summary:hover,.swb-row[open]>summary{background:rgba(127,127,127,.08);border-radius:8px;}
.swb-label{flex:0 0 280px;color:#374151;}
.swb-track{flex:1;height:16px;background:rgba(127,127,127,.10);border-radius:8px;overflow:hidden;}
.swb-bar{display:block;height:100%;border-radius:8px;min-width:4px;}
.swb-bar.swb-sea{background:#3f6b4d;}
.swb-bar.swb-pg{background:#1a8cff;}
.swb-bar.swb-s3{background:#c2410c;}
.swb-bar.swb-rs{background:#6b5a3f;}
.swb-val{flex:0 0 72px;text-align:right;font-variant-numeric:tabular-nums;font-weight:600;}
.swb-note{margin:4px 6px 10px 28px;padding:8px 12px;font-size:13px;line-height:1.45;color:#374151;background:rgba(127,127,127,.06);border-left:3px solid #9ca3af;border-radius:4px;}
.swb-legend{display:flex;flex-wrap:wrap;gap:6px 16px;margin-top:10px;padding-top:10px;border-top:1px solid rgba(127,127,127,.2);font-size:12px;color:#4b5563;}
.swb-legend i{display:inline-block;width:10px;height:10px;border-radius:3px;margin-right:6px;}
.swb-legend i.swb-sea{background:#3f6b4d;}
.swb-legend i.swb-pg{background:#1a8cff;}
.swb-legend i.swb-s3{background:#c2410c;}
.swb-legend i.swb-rs{background:#6b5a3f;}
.swb-pool{border:1px dashed rgba(127,127,127,.45);border-radius:10px;padding:10px 12px 12px;}
.swb-pool-title{font-size:13px;font-weight:700;color:#374151;margin-bottom:8px;}
.swb-pool-title span{font-weight:400;color:#6b7280;margin-left:6px;}
.swb-nodes{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;}
.swb-node{display:flex;flex-direction:column;gap:6px;border:1px solid rgba(127,127,127,.3);border-radius:8px;padding:8px;background:rgba(127,127,127,.04);}
.swb-node b{font-size:13px;color:#111827;}
.swb-pod{display:block;border:2px solid;border-radius:6px;padding:4px 8px;font-size:13px;font-weight:600;text-align:center;}
.swb-pod.swb-master{border-color:#3f6b4d;background:#e8f3ea;color:#14532d;}
.swb-pod.swb-vol{border-color:#0f766e;background:#e6f6f4;color:#115e59;}
.swb-pod.swb-filer{border-color:#1a8cff;background:#e8f2ff;color:#0b4f99;}
.swb-pod.swb-s3{border-color:#c2410c;background:#fff4ec;color:#7c2d12;}
.swb-pod.swb-pg{border-color:#6b5a3f;background:#f6f1e8;color:#443822;}
.swb-topo-notes{display:flex;flex-wrap:wrap;gap:6px 18px;margin-top:12px;font-size:12px;color:#4b5563;}
.swb-topo-notes i.swb-pod{display:inline-block;width:14px;height:12px;padding:0;margin-right:6px;vertical-align:-2px;}
@media (max-width:700px){
  .swb-nodes{grid-template-columns:repeat(2,1fr);}
  .swb-label{flex-basis:140px;}
}
</style>
