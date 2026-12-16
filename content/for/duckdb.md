---
title: "DuckDB"
technology: "DuckDB & DuckLake"
summary: "Run DuckDB analytics on lakehouse data you control. OpenEverest pairs the DuckLake provider's durable PostgreSQL catalog and Parquet storage with managed DuckDB compute, a SQL Explorer, data imports, snapshot history, and client endpoints."
description: "Self-host DuckDB analytics with OpenEverest, DuckLake, and Kubernetes. Keep Parquet data and catalog metadata on your infrastructure, then query it through a managed SQL Explorer and DuckDB endpoints."
tagline: "Durable lakehouse data with DuckDB compute on demand."
logo: "/images/for/duckdb/logo.svg"
weight: 16
draft: false
aliases:
  - "/for/ducklake/"

slides:
  - image: "/images/for/duckdb/for-duckdb-0.png"
    title: "DuckLake as an OpenEverest Instance"
    description: "Create and track a DuckLake lakehouse like any other OpenEverest Instance while its PostgreSQL catalog and object storage remain the durable data layer."
  - image: "/images/for/duckdb/for-duckdb-1.png"
    title: "A SQL Workspace for Your Lakehouse"
    description: "Start a DuckDB endpoint, browse the catalog, run bounded SQL, and inspect returned data without moving the lakehouse outside your cluster."
  - image: "/images/for/duckdb/for-duckdb-2.png"
    title: "Import Data from PostgreSQL"
    description: "Copy a PostgreSQL table into a DuckLake table with connection credentials kept in a Kubernetes Secret, then follow the import job from the Explorer."
  - image: "/images/for/duckdb/for-duckdb-3.png"
    title: "Understand the Lakehouse History"
    description: "Inspect DuckLake snapshots, schema versions, and table changes through reviewed queries directly in the Explorer."

capabilities:
  - icon: "storage"
    title: "Durable Open Tables"
    description: "Keep table data as Parquet in your object storage and DuckLake metadata in a PostgreSQL database. The lakehouse remains valid without active query compute."
  - icon: "scaling"
    title: "Compute That Can Stand Apart"
    description: "Create, replace, autoscale, or stop DuckDB endpoints independently of the data. Read endpoints support optional scale-to-zero while the connection stays stable."
  - icon: "database-engines"
    title: "DuckDB Explorer"
    description: "Run SQL, cancel queries, browse schemas and tables, preview bounded rows, profile returned data, and export results as CSV or JSON from OpenEverest."
  - icon: "config"
    title: "Declarative Data Movement"
    description: "Run one-off or scheduled DuckDB jobs for PostgreSQL, Parquet, CSV, and JSON imports, with idempotent checkpoints and incremental PostgreSQL watermarks."
  - icon: "private-deploy"
    title: "Controlled Access"
    description: "Keep catalog and object-storage credentials in Kubernetes Secrets, revalidate grants for client requests, and apply query limits and endpoint quotas."
  - icon: "multi-cloud"
    title: "Application and BI Connections"
    description: "Use the versioned HTTP client API or an optional PostgreSQL wire listener with existing clients and BI tools. Both execute DuckDB SQL against the managed endpoint."
  - icon: "backup"
    title: "Coordinated Recovery"
    description: "Pair a PostgreSQL catalog backup with retained Parquet objects, then restore the lakehouse into a new Instance without overwriting the source."
  - icon: "monitoring"
    title: "Visible Query Health"
    description: "Inspect endpoint readiness, query admission, job progress, usage accounting, and provider health metrics without coupling those signals to the data layer."

repos:
  - label: "provider-ducklake"
    url: "https://github.com/openeverest/provider-ducklake"
    description: "The OpenEverest provider that owns DuckLake catalog state, object-storage connection data, initialization, backup coordination, and recovery."
  - label: "plugin-duckdb"
    url: "https://github.com/openeverest/plugin-duckdb"
    description: "The Kubernetes-native DuckDB endpoint plugin, including the SQL Explorer, client APIs, query limits, data jobs, autoscaling, and scale-to-zero support."

powered_by:
  - name: "duckdb/duckdb"
    url: "https://github.com/duckdb/duckdb"
    description: "DuckDB is the embeddable analytical SQL engine used for fast local and lakehouse queries."
  - name: "duckdb/ducklake"
    url: "https://github.com/duckdb/ducklake"
    description: "DuckLake adds transactions, catalog metadata, snapshots, and table history to Parquet-backed lakehouse data."
  - name: "cloudnative-pg/cloudnative-pg"
    url: "https://github.com/cloudnative-pg/cloudnative-pg"
    description: "CloudNativePG supplies the PostgreSQL database that stores each DuckLake catalog and participates in coordinated backup and recovery."

ecosystem:
  - title: "PostgreSQL for the Catalog"
    label: "OpenEverest for PostgreSQL"
    url: "/for/postgresql/"
    description: "Run the DuckLake catalog database through OpenEverest on the same Kubernetes platform, with the backup and point-in-time recovery window the lakehouse needs."
  - title: "S3-Compatible Storage"
    label: "OpenEverest for SeaweedFS"
    url: "/for/seaweedfs/"
    description: "Keep Parquet data on self-hosted S3-compatible object storage. The DuckLake provider publishes explicit capability guarantees for verified storage backends."

faq:
  - question: "What is the difference between DuckDB and DuckLake?"
    answer: "DuckDB is the analytical SQL engine that runs queries. DuckLake is the durable table layer: Parquet objects in storage plus catalog metadata in PostgreSQL, with transactions and snapshot history. The DuckDB plugin attaches compute to a lakehouse managed by the DuckLake provider."
  - question: "Do the DuckLake provider and DuckDB plugin have to run together?"
    answer: "Use both for the complete OpenEverest lakehouse experience. They remain independent primitives: the provider can keep a lakehouse alive with no query workers, and the plugin can also run standalone against a generic DuckDB connection."
  - question: "What infrastructure does DuckLake require?"
    answer: "You need OpenEverest v2, CloudNativePG for the PostgreSQL catalog, and an S3-compatible OpenEverest BackupStorage. For provider-managed recovery, the referenced catalog also needs backup or point-in-time recovery configured. The provider does not create PostgreSQL or the storage bucket."
  - question: "Can I query the lakehouse from my applications?"
    answer: "Yes. The plugin exposes a versioned HTTP/JSON client API and can optionally publish a PostgreSQL v3 wire listener for compatible drivers and BI tools. The listener executes DuckDB SQL; PostgreSQL wire compatibility does not imply full PostgreSQL dialect compatibility."
  - question: "Can DuckDB compute scale to zero?"
    answer: "Read-only endpoints can use optional KEDA-backed activation and scale to zero. A stable HTTP or PostgreSQL endpoint accepts the first request while a worker starts. The plugin also supports CPU autoscaling with explicit replica bounds when scale-to-zero is not needed."
  - question: "Which object-storage backends are supported?"
    answer: "Capability claims are backend-specific. The provider currently verifies SeaweedFS and one pinned MinIO release through conformance tests, including the stated isolation and recovery guarantees. Other S3-compatible endpoints may work for basic operations, but unverified capabilities remain unknown rather than being presented as certified."
  - question: "How do backup and restore work?"
    answer: "A DuckLake backup coordinates a catalog backup with the retained Parquet objects at the original storage prefix. Restore seeds a new DuckLake Instance so independent DuckDB consumers are not overwritten. Recovery requires the retained objects and a compatible, available catalog restore point."
  - question: "Is this production-ready today?"
    answer: "Treat the provider and plugin as early v0.1 releases. Check the compatibility tables and release notes for the current OpenEverest, DuckDB, Kubernetes, and storage matrix. Test upgrade, recovery, access, and workload behavior for your environment before relying on them for production data."

cta_description: "Deploy OpenEverest on Kubernetes, connect a PostgreSQL catalog and object storage, and give your teams a self-hosted DuckDB lakehouse."

trademark_note: "DuckDB and DuckLake are names or trademarks of their respective projects. PostgreSQL is a trademark of The PostgreSQL Global Development Group. OpenEverest is not affiliated with, endorsed by, or sponsored by these organizations."
---

## One lakehouse, two independent responsibilities

The DuckLake provider owns durable state. It creates a dedicated PostgreSQL catalog and storage prefix, verifies that DuckDB can reach both, and publishes a connection contract. It does not keep query workers running beside the data.

The DuckDB plugin owns compute. It starts secured endpoints, runs bounded queries and data jobs, and adds the Explorer to OpenEverest. You can replace or remove that compute without moving or deleting the lakehouse.

That separation keeps the useful boundary simple: durable tables stay in open formats and independent query tools can attach when they are needed.
