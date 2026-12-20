---
title: "See What OpenEverest Is Asking from Your Kubernetes Cluster"
date: 2026-12-19T12:00:00Z
draft: false
image:
  url: oe-metrics.jpg
  attribution:
authors:
  - spron-in
tags:
  - OpenEverest
  - Prometheus
  - Grafana
  - Kubernetes
summary: >
  Configure Prometheus and Grafana to track OpenEverest inventory, requested
  vCPU, memory and storage, then export a support-ready snapshot without
  mistaking estimates for billing-grade metering.
---

How much database capacity did your OpenEverest installation request this
week? Which Instances grew? Which provider, namespace or customer owns the
capacity?

Those are different from asking how busy PostgreSQL, MongoDB or MySQL was.
Engine metrics answer workload questions. OpenEverest inventory metrics answer
platform questions:

- How many Instances exist, and which ones need attention?
- How much vCPU, memory and storage do their specs request?
- Which providers and backup integrations are active?
- How has that inventory changed over time?

OpenEverest exposes those answers through the controller's Prometheus endpoint.
You can now scrape them with an existing Prometheus installation, retain their
history, chart them in Grafana, and export a snapshot for support or a resource
review.

## Start with the metrics you already have

OpenEverest 2.0 exposes metrics at the controller metrics Service. They cover
providers, plugins, monitoring destinations, Instances, backups, restores,
health conditions, configured component replicas, and requested resources.

The resource metrics are:

```text
openeverest_instance_resource_requests{resource="cpu"}
openeverest_instance_resource_requests{resource="memory"}
openeverest_instance_resource_requests{resource="storage"}
openeverest_instance_resource_limits{resource="cpu"}
openeverest_instance_resource_limits{resource="memory"}
```

CPU is reported in cores, while memory and storage are reported in bytes.
OpenEverest calculates the values from the Instance spec and configured
replica counts.

That distinction matters. These are **requested resource estimates**, not a
measurement of CPU consumption. A provider may add defaults, a proxy, an
exporter or a sidecar that is not present in the Instance spec. Prometheus also
sees only what it successfully scrapes.

## Connect Prometheus

If you use the Prometheus Operator, enable the chart-provided ServiceMonitor:

```sh
helm upgrade everest-core openeverest/openeverest \
  --version 2.0.0-alpha.2 \
  --namespace everest-system \
  --reuse-values \
  --set controller.metrics.serviceMonitor.enabled=true \
  --set controller.metrics.serviceMonitor.labels.release=monitoring
```

Replace the `release` label with the one your Prometheus Operator selects. The
OpenEverest chart also creates the `everest-metrics-reader` ClusterRole, so
bind it to the Prometheus service account:

```sh
kubectl create clusterrolebinding prometheus-everest-metrics \
  --clusterrole=everest-metrics-reader \
  --serviceaccount=monitoring:monitoring-kube-prometheus-prometheus
```

If you do not use the Prometheus Operator, add the controller metrics Service
as a normal HTTPS scrape target and use the service account's Kubernetes
token. The
[resource-consumption how-to](https://openeverest.io/docs/next/how-tos/general/measure-resource-consumption/)
contains both configurations and the access check.

For multiple clusters, add a stable `cluster` label while Prometheus scrapes
the OpenEverest endpoint:

```yaml
metric_relabel_configs:
  - action: replace
    target_label: cluster
    replacement: production-eu
```

Use an installation identity, region and environment name, or another label
that survives Prometheus and controller restarts. Do not use a Pod or node
name. Prometheus `external_labels` help with federation and remote write, but
they do not appear in that Prometheus server's local query results.

## Ask useful questions with PromQL

Current requested vCPU by namespace:

```promql
sum by (cluster, openeverest_namespace) (
  openeverest_instance_resource_requests{resource="cpu"}
)
```

Current requested storage by Instance:

```promql
sum by (
  cluster,
  openeverest_namespace,
  openeverest_instance
) (
  openeverest_instance_resource_requests{resource="storage"}
)
```

Resource series do not carry the provider label. Join the metrics to the
Instance inventory:

```promql
sum by (cluster, openeverest_provider) (
  openeverest_instance_resource_requests{resource="cpu"}
  * on (
      cluster,
      openeverest_namespace,
      openeverest_instance
    )
    group_left(openeverest_provider)
    openeverest_instance_info
)
```

You can also find Instances that are not Ready, providers that are unhealthy,
backup storages that are not accepted, and backup schedules that have never
completed successfully.

## Import one dashboard, not a new monitoring stack

The OpenEverest resource-inventory dashboard uses the metrics described above.
It does not require a Grafana plugin, a database monitoring extension or a
different Prometheus distribution.

[Download the dashboard](https://raw.githubusercontent.com/openeverest/openeverest/main/docs/grafana/openeverest-resource-inventory.json),
open **Dashboards > New > Import** in Grafana, upload the JSON, and select the
Prometheus data source.

The dashboard gives you:

- fleet, provider and Instance counts;
- requested vCPU by provider;
- requested memory by namespace;
- requested vCPU and storage by Instance;
- active Instance health conditions;
- backup age.

![OpenEverest resource inventory dashboard in Grafana, showing cluster counts, requested vCPU and memory, and requested resources by instance.](openeverest-grafana-dashboard.png)

*The imported dashboard turns OpenEverest inventory into an operational view
of requested capacity.*

It supports a single cluster with no `cluster` label and multiple clusters when
Prometheus adds that label.

## Turn a chart into a support snapshot

For a quick audit or support request:

1. Select a range and filter by cluster, provider and namespace.
2. Open the **Requested vCPU per instance** or **Requested storage per
   instance** table.
3. Choose **Inspect > Data > Download CSV**.
4. Keep the range, cluster identifier, OpenEverest version and Prometheus
   retention policy beside the file.
5. Review the names and dimensions before sending it.

The table contains the state at the end of the selected range. The time-series
panels show how requested resources changed during that range.

This is useful because a report is no longer a screenshot with numbers that
cannot be reproduced. The recipient can see the inventory dimensions and the
scope. The OpenEverest how-to also includes queries for vCPU-hours over a
selected range.

## Know where the line is

Prometheus makes inventory visible, but visibility is not the same as billing.
The current resource endpoint has three important boundaries:

1. **It is spec-based.** Provider defaults and sidecars can be absent.
2. **It is sampled.** Scrape gaps and retention gaps affect historical totals.
3. **It does not record a durable ledger.** Deletion or a changed request is
   represented through time-series history, not an append-only usage interval.

The controller also reuses a computed inventory result for 10 seconds, so
changing Prometheus to a one-second scrape interval does not create
one-second source observations.

For support, capacity planning and operational reviews, requested-resource
history is valuable now. For contractual charging, the accounting policy must
also define resource ownership, what counts as vCPU, how partial intervals are
handled, correction rules, gaps, and long-term record retention.

That is the next step, not a reason to wait. Prometheus gives every
OpenEverest user a practical starting point today:

- scrape the inventory;
- keep a stable cluster identity;
- use a versioned dashboard;
- export data with its limits;
- improve the observation layer before introducing billing.

Start with the
[resource-consumption how-to](https://openeverest.io/docs/next/how-tos/general/measure-resource-consumption/).
It includes both Prometheus configurations, dashboard instructions, the common
queries, report export steps, and troubleshooting.
