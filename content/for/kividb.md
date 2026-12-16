---
title: "KiviDB"
technology: "KiviDB"
summary: "Run KiviDB, a multi-threaded, Redis-compatible database written in Rust, on any Kubernetes cluster. Create replicated or sharded clusters, size every node, schedule snapshot backups to S3-compatible storage, and copy the connection details from one UI and API. The provider is maintained by the KiviDB project and runs KiviDB through kividb-operator."
description: "Self-hosted KiviDB on Kubernetes with OpenEverest: replicated and sharded Redis-compatible clusters, per-node sizing, volume handling on delete, on-demand and scheduled snapshot backups to S3-compatible storage, and restore into a new instance."
tagline: "Redis-compatible, multi-threaded, on your platform."
logo: "/images/for/kividb/logo.png"
weight: 17
draft: false

# Carousel: screenshots are required; add a slide with `youtube:` for an embedded video.
slides:
  - image: "/images/for/kividb/for-kividb-0.png"
    title: "Create a KiviDB Instance"
    description: "Pick a namespace and a name, then choose the replication topology for one master with replicas or the sharded topology for KiviDB's cluster mode. The summary on the right shows every setting before you create."
  - image: "/images/for/kividb/for-kividb-1.png"
    title: "Shards, Replicas & Resources"
    description: "Set the number of shards and the replicas per shard, then size CPU, memory, and disk for every node. Pick the KiviDB version on the step before."
  - image: "/images/for/kividb/for-kividb-2.png"
    title: "Cluster Overview"
    description: "Check the status and copy the in-cluster host, port, user, password, and connection URL straight into any Redis client. Passwords stay hidden until you reveal them."
  - image: "/images/for/kividb/for-kividb-3.png"
    title: "Scheduled Backups"
    description: "Add a backup schedule with the KiviDB snapshots backup class, an S3-compatible storage, and a retention of the last N backups."
  - image: "/images/for/kividb/for-kividb-4.png"
    title: "Backups"
    description: "Take an on-demand backup at any time and follow it from running to succeeded, next to the backups your schedule creates."

# Key capabilities. `icon` maps to layouts/partials/feature-icon.html keywords.
capabilities:
  - icon: "database-engines"
    title: "Redis-Compatible"
    description: "KiviDB speaks the Redis protocol, so existing Redis clients connect to it. It is a multi-threaded database written in Rust and released under the AGPLv3."
  - icon: "scaling"
    title: "Replication or Sharding"
    description: "Run one master with replicas, or KiviDB's cluster mode with several shards, each a master with its own replicas. Change the replicas and the number of shards on a running instance."
  - icon: "resources"
    title: "Flexible Sizing"
    description: "Set CPU, memory, and disk per node, and grow the volumes of a running instance where the StorageClass allows it."
  - icon: "backup"
    title: "Snapshot Backups"
    description: "Take on-demand and scheduled snapshots to S3-compatible storage with count-based retention, and start a new replicated instance from a backup."
  - icon: "multi-cloud"
    title: "Reach It Anywhere"
    description: "Keep a replicated instance on a ClusterIP Service, or expose its master through a NodePort or LoadBalancer, on any cloud or on-premises."
  - icon: "monitoring"
    title: "Metrics for Prometheus"
    description: "Bind a monitoring destination and the provider turns on a metrics exporter in every pod, so your monitoring stack can scrape it."
  - icon: "config"
    title: "Versions and Engine Builds"
    description: "Choose the KiviDB version when you create an instance. The Instance API also selects the engine build (default, Lua, TLS, or full) and turns TLS on for clients."

# Open-source repositories powering this integration.
repos:
  - label: "openeverest-provider-kividb"
    url: "https://github.com/kividbio/openeverest-provider-kividb"
    description: "The OpenEverest provider for KiviDB, maintained by the KiviDB project and released under the Apache 2.0 license. It turns an Instance into a KiviDB cluster and reports its health back."

# Attribution to the projects that power KiviDB on OpenEverest.
powered_by:
  - name: "kividbio/kividb-operator"
    url: "https://github.com/kividbio/kividb-operator"
    description: "KiviDB clusters on OpenEverest are powered by the KiviDB Kubernetes Operator, which runs KiviDB masters, replicas, and shards on Kubernetes and takes the snapshots. The provider installs it with its Helm chart, or uses one that is already in the cluster."
  - name: "kividbio/kividb"
    url: "https://github.com/kividbio/kividb"
    description: "KiviDB is a multi-threaded, Redis-compatible database written in Rust and released under the AGPLv3. See the [KiviDB documentation](https://github.com/kividbio/kividb-docs) for its commands and settings."

# FAQ: rendered as an accordion and emitted as FAQPage structured data for SEO.
faq:
  - question: "Who maintains the KiviDB provider?"
    answer: "The KiviDB project maintains the provider, the operator, and KiviDB itself. The provider is a third-party provider in the OpenEverest Hub, built on the Provider SDK. File issues for it in the [provider repository](https://github.com/kividbio/openeverest-provider-kividb)."
  - question: "Is KiviDB free to run on OpenEverest?"
    answer: "OpenEverest is open source, KiviDB is released under the AGPLv3, and the provider and the operator are open source. OpenEverest runs KiviDB on your own Kubernetes cluster, in the cloud or on-premises."
  - question: "What is KiviDB, and how does it relate to Redis?"
    answer: "[KiviDB](https://github.com/kividbio/kividb) is a multi-threaded database written in Rust that speaks the Redis protocol, so Redis clients can connect to it. It is a separate project and is not affiliated with Redis Ltd. See the [KiviDB documentation](https://github.com/kividbio/kividb-docs) for the supported commands."
  - question: "How does OpenEverest run KiviDB under the hood?"
    answer: "The [openeverest-provider-kividb](https://github.com/kividbio/openeverest-provider-kividb) provider translates an OpenEverest `Instance` into a `KividbCluster` of the [KiviDB Kubernetes Operator](https://github.com/kividbio/kividb-operator), which provisions and manages KiviDB on Kubernetes, and reports the operator's status back on the `Instance`."
  - question: "Does OpenEverest support high availability and sharding for KiviDB?"
    answer: "Yes. Choose the replication topology for one master with replicas, or the sharded topology for KiviDB's cluster mode, where the hash slots are spread over several shards and each shard is a master with its own replicas. A cluster stays replicated or sharded for good: you cannot change the topology after creation."
  - question: "Which KiviDB versions are supported?"
    answer: "The provider currently offers KiviDB 1.3.0, which is the default, and 1.2.2, plus 1.2.1, which is marked deprecated. See the [provider repository](https://github.com/kividbio/openeverest-provider-kividb) for the current version list."
  - question: "How do backups and restores work?"
    answer: "Backups are snapshots of the master's data directory, written to S3-compatible storage such as Amazon S3, MinIO, Ceph RGW, or [SeaweedFS](/for/seaweedfs/). Take one on demand or on a schedule that keeps the last N backups. To restore, create a new replicated instance from a backup. Restoring into a running instance or into a sharded instance is not supported, and neither is point-in-time recovery."
  - question: "How do I connect to KiviDB?"
    answer: "The instance page shows the host, port, user, password, and a connection URL, and OpenEverest keeps them in a Kubernetes Secret. Connect with any Redis client; for a sharded instance, use a Redis Cluster client with the shown host as the seed. By default the host is a ClusterIP Service name inside the cluster, and a replicated instance can be exposed through a NodePort or LoadBalancer."
  - question: "How do I monitor KiviDB?"
    answer: "KiviDB has no metrics endpoint of its own. When a monitoring destination is bound to the instance, the provider turns on the operator's metrics exporter in every pod and publishes its endpoint, so a monitoring extension such as [monitoring-prometheus](https://github.com/openeverest/monitoring-prometheus) can create the scrape configuration."

# Optional override of the closing call-to-action text.
cta_description: "Deploy OpenEverest on any Kubernetes cluster and run your first KiviDB cluster in minutes."

# Trademark attribution, rendered at the bottom of the page.
trademark_note: "KiviDB is a project of the KiviDB project maintainers and is not affiliated with Redis Ltd. Redis is a registered trademark of Redis Ltd. OpenEverest is not affiliated with, endorsed by, or sponsored by Redis Ltd. These names are used for identification purposes only."
---
