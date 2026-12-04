---
title: "DocumentDB"
technology: "DocumentDB"
summary: "Stop splitting AI data across separate systems. Run MongoDB-compatible DocumentDB on Kubernetes with documents, metadata, and embeddings together, then manage replicas, TLS, snapshots, versions, and connections through one OpenEverest UI and API."
description: "Self-hosted DocumentDB on Kubernetes with OpenEverest: MongoDB-compatible APIs, documents and vector embeddings in one database, high availability, TLS, rolling maintenance, storage growth, monitoring, and VolumeSnapshot backups."
tagline: "Documents, vectors, and a familiar MongoDB API on your platform."
logo: "/images/for/documentdb/logo.png"
weight: 15
draft: false
aliases:
  - "/for/ai-database/"

slides:
  - image: "/images/for/documentdb/for-documentdb-0.png"
    title: "Start with a DocumentDB Preset"
    description: "Choose the DocumentDB replica-set preset, set a namespace and name, and create a three-node instance from a guided workflow."
  - image: "/images/for/documentdb/for-documentdb-1.png"
    title: "Size for High Availability"
    description: "Set replicas, CPU, memory, disk, and storage class in one step. The default runs one primary with two streaming replicas."
  - image: "/images/for/documentdb/for-documentdb-2.png"
    title: "Snapshot Backups and Restore"
    description: "Schedule VolumeSnapshot backups with retention, or name a completed backup when you provision a replacement instance."
  - image: "/images/for/documentdb/for-documentdb-3.png"
    title: "Connection Details in One Place"
    description: "See readiness, the MongoDB-compatible host and port, credentials, connection URL, resources, TLS, backup schedule, and advanced settings."

capabilities:
  - icon: "database-engines"
    title: "Documents + Vectors Together"
    description: "Keep BSON documents, metadata, source text, and embeddings in the same database, then query nearby vectors alongside their original data."
  - icon: "multi-cloud"
    title: "MongoDB-Compatible API"
    description: "Connect existing applications with familiar MongoDB drivers and tools. DocumentDB's gateway translates the wire protocol to a PostgreSQL-backed engine."
  - icon: "scaling"
    title: "High Availability"
    description: "Run one primary with up to two streaming replicas and automatic promotion when the primary fails. The DocumentDB preset starts with three nodes."
  - icon: "private-deploy"
    title: "TLS by Default"
    description: "Every connection is encrypted. OpenEverest can use a generated certificate, your cert-manager issuer, or a certificate stored in a Kubernetes Secret."
  - icon: "resources"
    title: "Scale and Maintain"
    description: "Grow storage, adjust replica count and resources, or raise the DocumentDB version. Restarting changes wait for explicit or standing maintenance approval."
  - icon: "backup"
    title: "Snapshot Backups and Restore"
    description: "Schedule retained CSI VolumeSnapshot backups of the primary and create a replacement instance from a completed cluster-local backup."
  - icon: "monitoring"
    title: "Prometheus Metrics"
    description: "Publish PostgreSQL and DocumentDB scrape endpoints to an ExtensionManaged monitoring destination without wiring metrics collectors by hand."

repos:
  - label: "provider-documentdb"
    url: "https://github.com/openeverest/provider-documentdb"
    description: "The dedicated OpenEverest provider for DocumentDB, its MongoDB-compatible gateway, replica-set topology, maintenance flow, TLS, and snapshot backups."
  - label: "provider-cloudnative-pg"
    url: "https://github.com/openeverest/provider-cloudnative-pg"
    description: "The OpenEverest PostgreSQL provider also exposes DocumentDB as an available PostgreSQL extension on supported PostgreSQL 18 images."

powered_by:
  - name: "documentdb/documentdb"
    url: "https://github.com/documentdb/documentdb"
    description: "DocumentDB is the open-source, MongoDB-compatible document database built on PostgreSQL, with document queries, search features, and native vector search."
  - name: "documentdb/documentdb-kubernetes-operator"
    url: "https://github.com/documentdb/documentdb-kubernetes-operator"
    description: "The operator runs the PostgreSQL engine, DocumentDB extension, and gateway on Kubernetes, with CloudNativePG managing the database cluster."
  - name: "cloudnative-pg/cloudnative-pg"
    url: "https://github.com/cloudnative-pg/cloudnative-pg"
    description: "CloudNativePG supplies the PostgreSQL cluster, replicas, failover, persistent storage, and rolling lifecycle underneath DocumentDB."

ecosystem:
  - title: "DocumentDB as a CloudNativePG Extension"
    label: "openeverest/provider-cloudnative-pg"
    url: "https://github.com/openeverest/provider-cloudnative-pg"
    description: "Already run PostgreSQL through OpenEverest? On supported PostgreSQL 18 images, enable the DocumentDB extension from the provider's extension catalog. Choose the dedicated provider when you need the complete MongoDB-compatible service and gateway."
  - title: "KServe for Model Serving"
    label: "OpenEverest for KServe"
    url: "/for/kserve/"
    description: "Pair the DocumentDB data layer with LLM endpoints served through OpenEverest and KServe, all on the same Kubernetes platform."

faq:
  - question: "What is DocumentDB, and how is it different from MongoDB?"
    answer: "DocumentDB is an open-source, PostgreSQL-backed database that implements the MongoDB wire protocol and a MongoDB-compatible document API. Applications can use familiar MongoDB drivers and tools, but the storage engine is PostgreSQL rather than MongoDB. Compatibility is broad; test application-specific commands and behavior before migration."
  - question: "Why use DocumentDB for an AI application?"
    answer: "It keeps the source text, metadata, and embedding in one BSON document. A vector query can return the nearest embeddings and the source documents together, without copying metadata into a separate vector database. DocumentDB exposes native vector search through aggregation stages such as `$vectorSearch` while retaining familiar document queries."
  - question: "How does OpenEverest run DocumentDB?"
    answer: "The dedicated [provider-documentdb](https://github.com/openeverest/provider-documentdb) turns an OpenEverest `Instance` into a resource for the [DocumentDB Kubernetes Operator](https://github.com/documentdb/documentdb-kubernetes-operator). That operator runs the DocumentDB extension and MongoDB-compatible gateway beside PostgreSQL on a CloudNativePG cluster. The provider reports readiness, connection details, credentials, and pending maintenance back to OpenEverest."
  - question: "What is the difference between the DocumentDB provider and the CloudNativePG extension?"
    answer: "The dedicated provider creates the complete DocumentDB service: the PostgreSQL engine, DocumentDB extension, MongoDB-compatible gateway, TLS endpoint, and replica-set lifecycle. The [CloudNativePG provider](https://github.com/openeverest/provider-cloudnative-pg) also offers the DocumentDB extension for supported PostgreSQL 18 images, which is the right path when you want DocumentDB capabilities inside a PostgreSQL cluster rather than a separately managed MongoDB-compatible service."
  - question: "Does DocumentDB on OpenEverest support high availability?"
    answer: "Yes. The replica-set topology supports one to three PostgreSQL instances: one primary and up to two streaming replicas. The DocumentDB preset defaults to three nodes and automatic promotion when the primary fails."
  - question: "How do backups and restores work?"
    answer: "The current provider uses the upstream operator's CSI VolumeSnapshot backups of the primary volume. You can schedule snapshots, set retention, or create one with a `documentdb.io/Backup` resource. Restore starts a new OpenEverest instance from a completed backup in the same Kubernetes namespace. These snapshots stay in the cluster; object-storage backups, in-place restore, and point-in-time recovery are not currently exposed."
  - question: "Are connections encrypted?"
    answer: "Yes. The DocumentDB gateway refuses unencrypted connections. Use the generated self-signed certificate, select a cert-manager Issuer or ClusterIssuer, or provide your own certificate Secret. The connection Secret includes the CA data clients need."
  - question: "Is DocumentDB free to run on OpenEverest?"
    answer: "DocumentDB is MIT licensed, and OpenEverest, provider-documentdb, the DocumentDB Kubernetes Operator, and CloudNativePG are open source. You still provide and operate the Kubernetes infrastructure and storage. The dedicated DocumentDB provider is currently a pre-alpha integration, with no supported upgrade path yet."
  - question: "Which versions are available?"
    answer: "The dedicated provider currently catalogs DocumentDB 1.0.0 and 1.0.1 and defaults to 1.0.1. Check the [provider repository](https://github.com/openeverest/provider-documentdb) for the current version matrix because the provider and upstream operator are evolving."

cta_description: "Deploy OpenEverest on Kubernetes and give your AI applications one self-hosted home for documents, metadata, and embeddings."

trademark_note: "DocumentDB and MongoDB are names or trademarks of their respective owners. OpenEverest is not affiliated with, endorsed by, or sponsored by those organizations. MongoDB compatibility does not mean affiliation or identical implementation."
---

## A simpler stack for AI

AI applications need the original content, its metadata, and its embedding to stay close. DocumentDB puts all three in one document, so vector retrieval can return the source without a second database or a sync job between systems.

Use MongoDB-compatible drivers to store application data, add an embedding, and query by similarity with `$vectorSearch`. OpenEverest takes care of the Kubernetes layer around that workload: replicas, persistent storage, encrypted connections, snapshots, version changes, and operational health.

Keep the flexibility of primitives, too. Use the dedicated DocumentDB provider for the complete MongoDB-compatible service, or enable the DocumentDB extension through the CloudNativePG provider when DocumentDB belongs inside an existing PostgreSQL deployment.
