---
title: "Send MariaDB metrics and logs to VictoriaMetrics with OpenTelemetry"
date: 2026-12-18T21:00:00
draft: true
image:
  url: maria-vm-blog-cover.jpg
authors:
  - spron-in
tags:
  - mariadb
  - monitoring
  - opentelemetry
  - victoriametrics
  - v2
summary: "OpenEverest providers publish the metrics endpoints and container logs they own. The OpenTelemetry extension turns that common contract into a complete metrics-and-logs pipeline for VictoriaMetrics and VictoriaLogs."
---

Database monitoring breaks down when every collector must know how every database
starts, names containers, exposes exporters, or stores logs. OpenEverest
`v2.0.0-alpha.2` moves that knowledge into a common provider contract.

A provider publishes what it owns:

- OpenMetrics endpoints in `Instance.status.monitoring.sources.metrics`
- Container streams in `Instance.status.monitoring.sources.logs`
- Identity labels that keep metrics and logs attributable to the right
  Instance, provider, component, namespace, and cluster

The OpenTelemetry monitoring extension consumes that contract. It does not know
that an Instance runs MariaDB. It only needs the published streams and endpoints.

This post builds the complete path from a MariaDB Instance to the
VictoriaMetrics stack: metrics go to VictoriaMetrics, and server logs go to
VictoriaLogs.

## How the data moves

![MariaDB metrics and logs flow through OpenTelemetry to the VictoriaMetrics and VictoriaLogs backends](otel-data-flow.svg)

For metrics, the extension creates one `PodMonitor` per provider component. Its
Target Allocator discovers the published exporter endpoints and hands them to
the destination collector.

For logs, the extension creates a DaemonSet collector when a bound Instance
publishes `sources.logs`. Each node agent:

1. Reads `/var/log/pods` on its own node.
2. Uses the provider's pod selector and container name to keep only the
   declared streams.
3. Groups multiline text with the provider's `multilineStart` expression.
4. Adds the OpenEverest identity fields.
5. Forwards records over cluster-local OTLP to the destination collector.

The node agents never receive the destination's credentials. The destination
collector owns authentication and exports metrics and logs to their respective
OTLP endpoints. File offsets are stored on the node, so an agent rollout does
not replay records it has already delivered.

## What the MariaDB provider publishes

MariaDB's server output is already a container stream, so no tailer sidecar is
needed. The provider declares that capability in its monitoring contract:

```yaml
componentTypes:
  mariadb:
    metrics: Exporter
    logs:
      source: Native
      types:
        - type: mariadb/server
```

For each live MariaDB Instance, it publishes a stream with the provider-owned
pod selector, the `mariadb` container, `Text` format, and a multiline rule:

```yaml
status:
  monitoring:
    sources:
      logs:
        - component: engine
          kind: mariadb
          podSelector:
            app.kubernetes.io/instance: orders
            app.kubernetes.io/name: mariadb
            core.openeverest.io/instance: orders
          container: mariadb
          types:
            - mariadb/server
          format: Text
          multilineStart: ^\d{4}-\d{2}-\d{2}[ T]
```

This is the key separation of responsibilities. MariaDB knows which container
carries its server stream. OpenTelemetry only needs the contract.

## Install the stack

The following commands use OpenEverest `v2.0.0-alpha.2` and the released
provider and monitoring extensions. The exact steps for your platform can
vary, but the component relationships are the same.

Add the chart repositories used for the prerequisites:

```bash
helm repo add jetstack https://charts.jetstack.io
helm repo add openeverest https://openeverest.github.io/helm-charts/
helm repo add prometheus-community https://prometheus-community.github.io/helm-charts
helm repo add open-telemetry https://open-telemetry.github.io/opentelemetry-helm-charts
helm repo add vm https://victoriametrics.github.io/helm-charts
helm repo update
```

Install cert-manager, the Prometheus Operator CRDs, and the OpenTelemetry
Operator:

```bash
helm upgrade --install cert-manager jetstack/cert-manager \
  --namespace cert-manager \
  --create-namespace \
  --set crds.enabled=true

helm upgrade --install prometheus-crds \
  prometheus-community/prometheus-operator-crds \
  --namespace monitoring \
  --create-namespace

helm upgrade --install otel-operator \
  open-telemetry/opentelemetry-operator \
  --namespace otel-system \
  --create-namespace
```

Install VictoriaMetrics, `vmauth`, and VictoriaLogs. Disable the VMAgent in
this example so metrics reach VictoriaMetrics only through OpenTelemetry rather
than also through native VictoriaMetrics scraping:

```bash
helm upgrade --install victoria vm/victoria-metrics-k8s-stack \
  --namespace victoria \
  --create-namespace \
  --set vmagent.enabled=false \
  --set vmauth.enabled=true \
  --set vmauth.spec.selectAllByDefault=true \
  --set vmauth.spec.unauthorizedUserAccessSpec.disabled=true \
  --set grafana.enabled=false \
  --set alertmanager.enabled=false \
  --set vmalert.enabled=false \
  --set vlsingle.enabled=true
```

The two `vmauth.spec` values turn `vmauth` into an authentication gateway.
`selectAllByDefault` makes it load the `VMUser` resources you create below.
Disabling `unauthorizedUserAccessSpec` removes the chart's default route, which
otherwise forwards requests without valid credentials to VictoriaMetrics.

The chart also installs kube-state-metrics, node-exporter, default rules, and
scrape definitions for Kubernetes components. Nothing scrapes them while the
VMAgent is disabled, but they start producing metrics if you enable it later.

Install the OpenEverest core. The chart includes the CRDs, so no separate CRD
release is required:

```bash
helm install everest-core openeverest/openeverest \
  --version 2.0.0-alpha.2 \
  --namespace everest-system \
  --create-namespace
```

## Install the MariaDB provider and OpenTelemetry extension

The Plugin Hub is the simplest path because the OpenEverest v2 UI already
bundles it. You can install providers and monitoring integrations directly
from the catalog, without preparing separate charts.

{{< tabs id="provider-otel-install" label="Choose how to install the provider and extension" >}}
{{< tab name="Plugin Hub" >}}
Open **Plugin Hub**, select **MariaDB** in the providers view, and click
**Install**. In the integrations view, open **OpenTelemetry** and install it the
same way. The detail drawer shows the versions, capabilities, supported
topologies, and maintenance metadata before installation:

<img src="mariadb-install-drawer.png" alt="The MariaDB provider detail drawer in the OpenEverest Plugin Hub" style="display:block;width:100%;max-width:480px;height:auto;margin:0 auto;">

After installation, the drawer switches from **Install** to **Uninstall** and
the provider or extension reports its installed version in the catalog.
{{< /tab >}}
{{< tab name="Helm" >}}
You can install the same catalog entries from the command line:

```bash
helm upgrade --install provider-mariadb \
  oci://ghcr.io/openeverest/charts/provider-mariadb \
  --namespace everest-system

helm upgrade --install monitoring-otel \
  oci://ghcr.io/openeverest/charts/monitoring-otel \
  --namespace everest-system \
  --set collector.image=ghcr.io/open-telemetry/opentelemetry-collector-releases/opentelemetry-collector-contrib:0.162.0
```

The collector image must include the Prometheus and filelog receivers, the
`k8sattributes`, `filter`, and `transform` processors, and both OTLP exporters.
{{< /tab >}}
{{< /tabs >}}

Confirm the provider registered and the extension claimed its class:

```bash
kubectl get providers mariadb
kubectl get monitoringclasses opentelemetry
```

The stack below shows the relationship between the VictoriaMetrics components
used in this post. In this setup, OpenTelemetry sends both signals to `vmauth`;
`vmauth` then routes metrics and logs to their respective storage services.

![VictoriaStack architecture](victoriastack.webp)

*Image: [VictoriaMetrics stack documentation](https://docs.victoriametrics.com/victoriastack/).*

## Put vmauth in front of VictoriaStack

Production traffic should cross one authenticated, routable VictoriaStack
endpoint instead of reaching each storage backend directly. The chart already
deployed `vmauth`, so all that is left is to define who can use it.

Create two users: `opentelemetry` can only write, and `observer` can only read.
Replace both passwords before applying the manifest:

```yaml
apiVersion: v1
kind: Secret
metadata:
  name: opentelemetry-vmauth
  namespace: victoria
stringData:
  password: replace-with-writer-password
---
apiVersion: v1
kind: Secret
metadata:
  name: observer-vmauth
  namespace: victoria
stringData:
  password: replace-with-reader-password
---
apiVersion: operator.victoriametrics.com/v1beta1
kind: VMUser
metadata:
  name: opentelemetry
  namespace: victoria
spec:
  username: opentelemetry
  passwordRef:
    name: opentelemetry-vmauth
    key: password
  targetRefs:
    - paths:
        - /metrics/opentelemetry/.*
      drop_src_path_prefix_parts: 1
      static:
        url: http://vmsingle-victoria-victoria-metrics-k8s-stack.victoria.svc:8428
    - paths:
        - /logs/insert/opentelemetry/.*
      drop_src_path_prefix_parts: 1
      static:
        url: http://vlsingle-victoria-victoria-metrics-k8s-stack.victoria.svc:9428
---
apiVersion: operator.victoriametrics.com/v1beta1
kind: VMUser
metadata:
  name: observer
  namespace: victoria
spec:
  username: observer
  passwordRef:
    name: observer-vmauth
    key: password
  targetRefs:
    - paths:
        - /metrics/api/v1/query
        - /metrics/api/v1/query_range
        - /metrics/api/v1/series
        - /metrics/api/v1/labels
        - /metrics/api/v1/label/.+/values
      drop_src_path_prefix_parts: 1
      static:
        url: http://vmsingle-victoria-victoria-metrics-k8s-stack.victoria.svc:8428
    - paths:
        - /logs/select/.*
      drop_src_path_prefix_parts: 1
      static:
        url: http://vlsingle-victoria-victoria-metrics-k8s-stack.victoria.svc:9428
```

The `observer` metrics routes are listed one by one because `/api/v1/` also
contains write and delete endpoints in VictoriaMetrics.

Check that `vmauth` rejects anonymous requests and accepts the reader:

```bash
kubectl -n victoria port-forward \
  svc/vmauth-victoria-victoria-metrics-k8s-stack 8427:8427
```

In a second terminal:

```bash
# No credentials: 401
curl -s -o /dev/null -w '%{http_code}\n' \
  'http://127.0.0.1:8427/metrics/api/v1/query?query=1'

# Reader credentials: 200
curl -s -o /dev/null -w '%{http_code}\n' \
  -u observer:replace-with-reader-password \
  'http://127.0.0.1:8427/metrics/api/v1/query?query=1'
```

`selectAllByDefault` admits every `VMUser` the operator can see. For a real
installation, set `vmauth.spec.userSelector` and
`vmauth.spec.userNamespaceSelector` in the chart values instead. Keep `vmauth`
settings in the chart values rather than editing the `VMAuth` resource, because
the next `helm upgrade` can revert manual changes.
Terminate TLS at `vmauth` or at the ingress in front of it, and reference the CA
from the OpenEverest destination's `spec.tls.ca.secretKeyRef`.

## Connect OpenTelemetry to vmauth

Choose the UI or a custom resource. Both create the same
`MonitoringDestination` resource.

{{< tabs id="otel-destination" label="Choose how to create the destination" >}}
{{< tab name="Web UI" >}}
Open **Backups storage & monitoring > Monitoring destinations**, select **Add
destination**, and choose the `OpenTelemetry (OTLP)` type. Enter the metrics
and logs ingestion endpoints, authentication details, protocols, headers, and
scrape interval:

![The Add monitoring destination form with OpenTelemetry endpoints and authentication settings](otel-destination-ui.png)

The UI writes the Kubernetes resource shown in the **Custom resource** tab.
{{< /tab >}}
{{< tab name="Custom resource" >}}
Create a destination in the same namespace as the database. A Secret cannot be
referenced across namespaces, so `victoria-writer` repeats the `opentelemetry`
username and the same password you stored in `opentelemetry-vmauth`:

```yaml
apiVersion: v1
kind: Secret
metadata:
  name: victoria-writer
  namespace: databases
stringData:
  username: opentelemetry
  password: replace-with-writer-password
---
apiVersion: monitoring.openeverest.io/v1alpha1
kind: MonitoringDestination
metadata:
  name: victoria-otel
  namespace: databases
spec:
  classRef:
    name: opentelemetry
  authentication:
    mode: BasicAuth
    credentialsSecretRef:
      name: victoria-writer
  parameters:
    endpoint: http://vmauth-victoria-victoria-metrics-k8s-stack.victoria.svc:8427/metrics/opentelemetry
    protocol: http/protobuf
    logsEndpoint: http://vmauth-victoria-victoria-metrics-k8s-stack.victoria.svc:8427/logs/insert/opentelemetry
    logsProtocol: http/protobuf
    interval: 30s
```

`endpoint` and `protocol` control metrics. `logsEndpoint` and `logsProtocol`
control logs. If the logs values are omitted, the extension uses the metrics
endpoint for both signals. The separate fields let one destination point to
different services or use a different transport for each signal.
{{< /tab >}}
{{< /tabs >}}

The OTLP/HTTP exporter appends `/v1/metrics` and `/v1/logs`. `vmauth` removes
only the first `/metrics` or `/logs` route segment, leaving the native
VictoriaMetrics and VictoriaLogs ingestion paths.

The write credentials are injected by `secretKeyRef` into the destination
collector; the node log agents never see them. Dashboards and operators use the
`observer` account, so they never need the ingestion credentials.

## Send a MariaDB Instance to the destination

In the OpenEverest UI, choose the OpenTelemetry destination during the
**Monitoring** step of MariaDB creation. A cluster can send telemetry to more
than one destination if needed.

![The MariaDB creation wizard with the OpenTelemetry destination selected](mariadb-otel-ui.png)

You can do the same declaratively by creating a small MariaDB Instance and
naming the destination in
`spec.monitoring.destinations`:

```yaml
apiVersion: core.openeverest.io/v1alpha1
kind: Instance
metadata:
  name: orders
  namespace: databases
spec:
  providerRef:
    name: mariadb
  topology:
    type: standalone
  components:
    engine:
      type: mariadb
      replicas: 1
      resources:
        requests:
          cpu: 250m
          memory: 512Mi
        limits:
          cpu: "1"
          memory: 1Gi
      storage:
        size: 5Gi
  monitoring:
    destinations:
      - name: victoria
        destinationRef:
          name: victoria-otel
```

OpenEverest creates one binding for that destination entry:

```bash
kubectl -n databases get monitoringbindings
kubectl -n databases get instance orders \
  -o jsonpath='{.status.monitoring.sources}'
```

The source status should contain both a metrics endpoint and this log stream:

```text
component=engine
kind=mariadb
container=mariadb
types=mariadb/server
format=Text
```

The extension also creates these workloads:

```bash
kubectl -n databases get opentelemetrycollectors
kubectl -n databases get daemonsets,deployments,statefulsets
```

`oe-victoria-otel` is the destination collector. The
`oe-victoria-otel-logs` collector runs as a DaemonSet and reads only the
published container streams in the `databases` namespace.

## Verify metrics through vmauth

Port-forward `vmauth` and query an exporter metric with the read-only user:

```bash
kubectl -n victoria port-forward \
  svc/vmauth-victoria-victoria-metrics-k8s-stack 8427:8427

curl -G \
  -u observer:replace-with-reader-password \
  --data-urlencode 'query=mysql_up{openeverest_instance="orders"}' \
  http://127.0.0.1:8427/metrics/api/v1/query
```

The result should include `openeverest_instance="orders"`,
`openeverest_provider="mariadb"`, `openeverest_component="engine"`, and
`openeverest_kind="mariadb"`.

You can also confirm export from the collector itself:

```bash
kubectl -n databases port-forward \
  svc/oe-victoria-otel-collector-monitoring 8888:8888

curl -s http://127.0.0.1:8888/metrics |
  grep otelcol_exporter_sent_metric_points
```

## Verify logs through vmauth

Query VictoriaLogs through the same `vmauth` service and the read-only user:

```bash
curl -G \
  -u observer:replace-with-reader-password \
  --data-urlencode 'query=openeverest_instance:="orders"' \
  --data-urlencode 'limit=20' \
  http://127.0.0.1:8427/logs/select/logsql/query
```

Each result contains the original MariaDB log body plus these fields:

```text
openeverest_instance=orders
openeverest_namespace=databases
openeverest_provider=mariadb
openeverest_component=engine
openeverest_kind=mariadb
openeverest_log_types=mariadb/server
```

The multiline rule keeps continuation text with the record that started it.
For example, `ready for connections` and its following `Version:` line arrive
as one log record.

The destination collector's telemetry confirms the second half of the path:

```bash
curl -s http://127.0.0.1:8888/metrics |
  grep otelcol_exporter_sent_log_records
```

## Operational boundaries

The provider contract deliberately names a container stream, not a file. That
keeps collectors out of database data volumes and gives the provider control
over sensitive log types.

If an engine writes audit or slow-query logs only to files, the provider must
add a tailing sidecar and publish that sidecar's container stream. A collector
does not guess file paths or mount data volumes.

The log agent needs read access to `/var/log/pods` on each node and therefore
runs with enough privilege to read CRI logs. It is scoped to the destination
namespace, filters to provider-published selectors and containers, and sends
through the destination collector so it never holds backend credentials.

## One contract, no collector-side provider code

The important result is not a MariaDB-specific VictoriaMetrics integration.
The provider publishes a stable contract, OpenEverest binds it to a monitoring
destination, and the OTel extension carries the signals.

That same pattern works when a provider adds native JSON logs, a sidecar stream
for file-based audit logs, or metrics with different credentials and TLS. The
destination stays an OpenEverest resource, and the provider remains the only
place that knows database-specific details.

<div class="not-prose" style="display:flex;align-items:center;justify-content:space-between;gap:1.5rem;margin:2.5rem 0 2rem;padding:1.5rem;border:1px solid #dce2ec;border-radius:14px;background:#f7f9fc;flex-wrap:wrap">
  <div style="max-width:38rem">
    <strong style="display:block;margin-bottom:.35rem;color:#161641;font-size:1.25rem">Try the complete MariaDB observability path</strong>
    <span style="color:#5f6b7d">Run OpenEverest in your Kubernetes cluster, connect a MariaDB Instance to OpenTelemetry, and explore VictoriaStack and MariaDB with their upstream communities.</span>
  </div>
  <div style="display:flex;flex-wrap:wrap;gap:.65rem">
    <a href="https://openeverest.io/docs/next/quick-install/" style="display:inline-flex;align-items:center;min-height:42px;padding:.65rem 1rem;border-radius:7px;background:#161641;color:#fff;font-weight:650;text-decoration:none">Try OpenEverest</a>
    <a href="https://docs.victoriametrics.com/victoriastack/" style="display:inline-flex;align-items:center;min-height:42px;padding:.65rem 1rem;border:1px solid #161641;border-radius:7px;background:#fff;color:#161641;font-weight:650;text-decoration:none">VictoriaStack docs</a>
    <a href="https://mariadb.org/" style="display:inline-flex;align-items:center;min-height:42px;padding:.65rem 1rem;border:1px solid #161641;border-radius:7px;background:#fff;color:#161641;font-weight:650;text-decoration:none">MariaDB Foundation</a>
  </div>
</div>
