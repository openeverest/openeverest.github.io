---
title: "PostgreSQL Extensions on Kubernetes: From Custom Images to OCI Volumes"
date: 2026-12-08T08:30:00+03:00
draft: false
image:
  url: pg-extensions-cover.png
  attribution:
authors:
  - spron-in
tags:
  - blog
  - postgresql
  - kubernetes
  - extensions
  - cloudnativepg
summary: How PostgreSQL operators moved from rebuilding database images and downloading packages at startup to distributing immutable extension artifacts with Kubernetes image volumes.
---

PostgreSQL's extension ecosystem is one of the reasons the database can cover so many workloads. An extension can add data types, functions, access methods, background workers, monitoring, or sharding capabilities without changing PostgreSQL itself.

On a traditional Linux host, the workflow is usually simple: install a package for the exact PostgreSQL version, then enable the extension in each database that needs it:

```shell
sudo apt install postgresql-18-postgis-3
psql -d app -c 'CREATE EXTENSION postgis;'
```

Those are two different operations. The package makes control files, SQL scripts, and possibly shared libraries available to the server. `CREATE EXTENSION` activates the packaged objects in one database.

## Why containers make this harder

Containers are immutable and normally contain only what was present when the image was built. If an extension is missing, the conventional solution is to add it to the image:

```dockerfile
FROM postgres:18
RUN apt-get update \
    && apt-get install -y postgresql-18-postgis-3 \
    && rm -rf /var/lib/apt/lists/*
```

This works, but every organization eventually confronts the same trade-offs:

- The database image grows as extensions accumulate, even when most clusters do not use them.
- Adding or updating one extension can require rebuilding, scanning, publishing, and deploying the whole image.
- Teams must maintain compatible variants for PostgreSQL versions, operating-system distributions, and CPU architectures.
- A broad base image increases the attack surface and can make vulnerability ownership unclear.

In principle, an operator can download extensions at startup and place them in a shared or ephemeral filesystem. In practice, it must also solve binary compatibility, upgrades, rollback, dependency management, network failures, and disconnected environments.

That is where PostgreSQL operators have experimented with several distribution models.

## Download an extension at Pod startup

In 2021, [StackGres](https://stackgres.io/) introduced a mechanism for loading extensions into an otherwise immutable PostgreSQL container. Users declare the extensions in an `SGCluster` resource, and StackGres downloads matching packages from a repository when the Pod starts. Its catalog supports many PostgreSQL versions and extensions.

![StackGres-style extension download at Pod startup](extension-download.svg)

[Percona Operator for PostgreSQL](https://docs.percona.com/percona-operator-for-postgresql/3.1.1/custom-extensions/) added experimental support for custom extensions in 2.3.0. Its approach did not include a default public catalog. Instead, users build a package for the target PostgreSQL version and platform, upload it to S3-compatible storage, and reference it in the custom resource:

```yaml
spec:
  extensions:
    storage:
      type: s3
      bucket: pg-extensions
      region: eu-central-1
      endpoint: s3.eu-central-1.amazonaws.com
      secret:
        name: cluster1-extensions-secret
    custom:
      - name: pg_stat_kcache
        version: 2.3.1
```

This model is flexible because it allows an organization to distribute extensions independently from the database image. It also shifts a substantial amount of lifecycle work to the user:

- Extension packages must be rebuilt and uploaded whenever their dependency matrix changes.
- Every Pod restart depends on the availability and performance of external object storage.
- Downloads and extraction complicate startup and add another failure mode.
- Native libraries must match the PostgreSQL major version, distribution, libc dependencies, and CPU architecture of the database image.
- Running in an air-gapped environment requires a private, reachable object store and an image-building pipeline of its own.

StackGres later added an [extension cache](https://stackgres.io/doc/latest/administration/extensions/cache/) backed by persistent storage. Caching helps with repeated pulls, but the cluster still needs a working packaging and distribution system.

## Dynamic OCI registries

Another approach was [Dynamic OCI Registry (DOCIR)](https://www.youtube.com/watch?v=PNvAefbcGiA), explored by StackGres creator Álvaro Hernández. Instead of uploading an extension archive to object storage, an extension is represented as an OCI image layer. A registry can compose the requested image and extension layers on demand.

For example, the proposed syntax could produce a PostgreSQL 16.3 image containing `rum`, `ltree`, and `citus`:

```shell
docker pull 42.pga.sh/pga/postgres-16.3/e/rum/ltree/citus
```

The result preserves the familiar container registry workflow: immutable artifacts, digests, access control, and caching. However, the idea never achieved broad adoption. A dynamic registry needs new registry behavior, and the broader ecosystem still has to agree on image layout, compatibility metadata, verification, and composition rules.

It is an elegant idea, but production adoption matters as much as the transport mechanism.

## PostgreSQL paths meet Kubernetes image volumes

The strongest current approach combines a PostgreSQL 18 capability with a Kubernetes primitive:

- PostgreSQL's [`extension_control_path`](https://www.postgresql.org/docs/18/runtime-config-client.html#GUC-EXTENSION-CONTROL-PATH) lets the server search additional directories for extension control files.
- Kubernetes [image volumes](https://kubernetes.io/docs/tasks/configure-pod-container/image-volumes/) mount content from an OCI registry directly into a Pod as a read-only volume.

![PostgreSQL extension distributed as an OCI image volume](extension-image-volume.svg)

The extension is built for a specific compatibility target and published as a registry artifact. Kubernetes mounts that artifact under a path such as `/extensions/pgvector`, and the operator adds its directories to PostgreSQL's search paths:

```ini
extension_control_path = '/extensions/pgvector/share'
dynamic_library_path = '/extensions/pgvector/lib'
```

`extension_control_path` solves discovery of the extension's `.control` and related installation files. `dynamic_library_path` is separately required for many C-based extensions because a running server must also locate their shared libraries. Extensions that need `shared_preload_libraries` still require the corresponding PostgreSQL setting and a restart.

`CREATE EXTENSION` remains the final, database-level operation. Mounting an image makes the package available to the PostgreSQL server; it does not activate the extension in every database.

[CloudNativePG](https://cloudnative-pg.io/docs/1.31/imagevolume_extensions/) implemented this model through `.spec.postgresql.extensions`. When a cluster selects an extension, the operator mounts its OCI image, configures the relevant PostgreSQL paths, and performs a rolling update when required. A `Database` resource can then reconcile the actual `CREATE EXTENSION` operation.

For this CloudNativePG flow, the documented requirements are:

- PostgreSQL 18 or later
- Kubernetes 1.35 or later, with a runtime that supports image volumes
- Matching PostgreSQL major version, operating system, and CPU architecture
- A CloudNativePG-compatible layout for the extension image

Kubernetes image volumes first appeared in 1.31 and became stable in 1.36. Requiring 1.35 or later in the CloudNativePG integration reflects its supported configuration, while 1.36 removes the need to treat the Kubernetes feature itself as pre-GA.

This approach is not automatic compatibility. The operator still needs trusted extension images, and publishers still need to build multi-architecture variants, scan dependencies, publish signed and attestable artifacts, and test upgrades. It does, however, replace a custom downloader and external storage protocol with OCI registries and Kubernetes scheduling primitives.

CloudNativePG maintains [official extension images and catalogs](https://github.com/cloudnative-pg/postgres-extensions-containers) for selected extensions. That catalog is deliberately focused: the team has to review, build, test, and maintain each additional extension across supported PostgreSQL and platform combinations.

### CNPG Extensions: scaling the catalog

[CNPG Extensions](https://cnpg-extensions.github.io/) demonstrates how automation can expand that model beyond a small curated set. The community catalog provides more than 100 extensions, including popular choices such as pgvector, PostGIS, TimescaleDB, `pg_cron`, `pg_repack`, pg_duckdb, pg_graphql, and many others.

The important part is not just the number of packages. The project packages extensions as versioned OCI artifacts and publishes image catalogs that CloudNativePG can consume. Its build pipeline also tracks license information, software bills of materials, provenance, and vulnerabilities, so the catalog can be treated as a supply-chain input rather than an unreviewed collection of binaries. Catalogs are signed, and users can pin an image digest when deterministic versions matter more than automatic patch updates.

The project is primarily maintained by Jeremy Schneider and stays focused on the work that tends to limit extension catalogs: repeatable packaging, multi-version automation, metadata, security, and fast updates. That makes it useful not only for discovering an extension, but also for understanding when and why it changes.

The [CloudNativePG provider in OpenEverest](https://github.com/openeverest/provider-cloudnative-pg) uses the CNPG Extensions catalog alongside the official CloudNativePG catalog. This gives users a substantially broader PostgreSQL extension ecosystem without putting every extension into the provider's database image. The provider can expose a catalog entry as a primitive while OCI digests, compatibility checks, and the image-volume mechanism keep the deployment reproducible.

## Which model should operators choose?

<div class="pg-extensions-table-wrap">
  <table class="pg-extensions-table">
    <thead>
      <tr>
        <th>Approach</th>
        <th>Why use it</th>
        <th>What it costs</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <th scope="row">Database image</th>
        <td>Predictable at runtime; no extra distribution step.</td>
        <td>Full image rebuilds and a large compatibility matrix.</td>
      </tr>
      <tr>
        <th scope="row">Startup download</th>
        <td>Extensions stay independent from the base image.</td>
        <td>Custom storage, packaging, and a startup-time network dependency.</td>
      </tr>
      <tr>
        <th scope="row">Dynamic OCI registry</th>
        <td>Composes an image from registry-hosted layers.</td>
        <td>Special registry behavior and broad ecosystem adoption.</td>
      </tr>
      <tr>
        <th scope="row">OCI image volumes</th>
        <td>Uses standard Kubernetes and registry primitives.</td>
        <td>PostgreSQL 18+, a compatible runtime, and trusted extension artifacts.</td>
      </tr>
    </tbody>
  </table>
</div>

OCI image volumes are the first option here that removes both the monolithic database image and the custom extension downloader. The core pieces — OCI registries, immutable image references, admission controls, signatures, scans, and Kubernetes volume mounts — already exist.

That does not make extension management trivial. Compatibility and security remain real responsibilities. It does make the mechanism simpler: package one compatible extension, mount its immutable artifact, tell PostgreSQL where to find it, and reconcile `CREATE EXTENSION` declaratively.

For now, that looks like the most practical direction for PostgreSQL on Kubernetes.

## Try PostgreSQL extensions with OpenEverest

OpenEverest uses providers to expose database capabilities without embedding every integration into the platform. Explore the CloudNativePG provider, or install OpenEverest and try PostgreSQL on your own cluster.

<div class="pg-extensions-cta">
  <a class="pg-extensions-cta-primary" href="https://openeverest.io/docs/next/quick-install/">Install OpenEverest</a>
  <a class="pg-extensions-cta-secondary" href="https://github.com/openeverest/provider-cloudnative-pg">Explore the CloudNativePG provider</a>
</div>

<style>
.pg-extensions-table-wrap{margin:24px 0 32px;overflow-x:auto;border:1px solid #dce3ee;border-radius:12px;box-shadow:0 5px 18px rgba(22,22,65,.06)}
.pg-extensions-table{width:100%;margin:0!important;border-collapse:collapse;min-width:680px;font-size:15px;line-height:1.5}
.pg-extensions-table th,.pg-extensions-table td{padding:16px 18px;border:0;border-bottom:1px solid #e6ebf2;vertical-align:top}
.pg-extensions-table thead th{background:#161641;color:#fff;font-size:13px;letter-spacing:.04em;text-transform:uppercase}
.pg-extensions-table tbody th{width:23%;color:#161641;font-size:15px}
.pg-extensions-table tbody td{color:#526274}
.pg-extensions-table tbody tr{background:#fff}
.pg-extensions-table tbody tr:nth-child(even){background:#f8f9fc}
.pg-extensions-table tbody tr:last-child th,.pg-extensions-table tbody tr:last-child td{border-bottom:0}
.pg-extensions-table-recommended th,.pg-extensions-table-recommended td{background:#edf9f4}
.pg-extensions-table-recommended span{display:block;width:max-content;margin-top:7px;padding:2px 8px;border-radius:999px;background:#0aa66e;color:#fff;font-size:10px;letter-spacing:.05em;text-transform:uppercase}
.pg-extensions-cta{display:flex;flex-wrap:wrap;gap:12px;margin:24px 0 40px}
.pg-extensions-cta a{display:inline-flex;align-items:center;justify-content:center;padding:10px 18px;border-radius:7px;font-size:15px;font-weight:700;text-decoration:none}
.pg-extensions-cta-primary{background:#0aa66e;color:#fff!important}
.pg-extensions-cta-secondary{border:1px solid #bfc9d8;background:#fff;color:#161641!important}
</style>
