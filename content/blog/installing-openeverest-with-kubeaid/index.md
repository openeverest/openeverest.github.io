---
title: "Installing OpenEverest with KubeAid"
date: 2026-12-16T00:00:00
draft: false
image:
    url: kubeaid-architecture.svg
    attribution: https://github.com/Obmondo/KubeAid
authors:
 - Rishi Mondal
tags:
 - tutorial
 - getting-started
 - kubernetes
 - gitops
summary: A walkthrough of running OpenEverest as a GitOps-managed Argo CD Application on a KubeAid cluster, instead of a one-off helm install.
---

A plain `helm install everest openeverest/openeverest` gets you a working cluster in five minutes, and that's the right call for a laptop or a demo. The moment OpenEverest is managing real databases on a real cluster, you want that install to be something you can review in a pull request, roll back with `git revert`, and reproduce exactly on a second cluster. That's what [KubeAid](https://github.com/Obmondo/KubeAid) gives you: **every addon on the cluster, OpenEverest included, lives as a Git-tracked Argo CD `Application`, not a command someone ran once from their laptop.**

This post covers both halves: bootstrapping a cluster with KubeAid, then adding OpenEverest to it the GitOps way.

## How the pieces fit together

<img src="kubeaid-architecture.svg" alt="KubeAid architecture diagram: ClusterAid bootstraps and pivots Cluster API into the cluster; Argo CD then pulls chart definitions from the KubeAid repo and values from your own kubeaid-config repo, and applies the platform stack and your applications" style="max-width: 720px; width: 100%; height: auto;">

Two repos, two jobs:

- **KubeAid** holds the chart definitions: vendored upstream charts, each wrapped with sane defaults. You don't fork this for day-to-day changes.
- **kubeaid-config** (your own repo) holds the values: which addons are on, at what version, with which settings, per cluster.

The `clusteraid` runs once, to bootstrap the cluster and hand control to Argo CD. After that, Argo CD is the only thing that talks to the cluster; you talk to Git.

Not every Application is a Helm chart from KubeAid, though. Looking at the live apps on a cluster bootstrapped this way:

- `root` is the app-of-apps itself: a Helm chart that lives inside `kubeaid-config` (`k8s/<cluster>/argocd-apps`), not KubeAid. It renders every other `Application` object, including the two below, and is the one Argo CD syncs first.
- `argocd`, `cert-manager`, `sealed-secrets`, and `openeverest` each pull a Helm chart straight from KubeAid's `argocd-helm-charts/<name>` path, pinned to the same KubeAid release (`41.1.0` here). These are the vendored, reusable pieces.
- `kube-prometheus` isn't a Helm chart at all. KubeAid builds it as plain Kubernetes manifests via a Jsonnet pipeline (`build/kube-prometheus/` in the KubeAid repo), and the rendered output is committed straight into `kubeaid-config` (`k8s/<cluster>/kube-prometheus`). The Application just points Argo CD at that directory (`directory: {recurse: true}`), no chart involved. It deploys VictoriaMetrics Operator and its CRDs (`VMServiceScrape`, `VMRule`, `VMNodeScrape`, `VMPodScrape`) into the `monitoring` namespace, not the classic `prometheus-operator`.
- `secrets` is the same pattern as `kube-prometheus`: a plain directory (`k8s/<cluster>/sealed-secrets`) holding the actual `SealedSecret` objects, the encrypted values themselves, separate from the `sealed-secrets` Application above, which is only the controller that decrypts them.

So "every addon is Git-tracked" doesn't mean every addon is a Helm chart. Some are rendered manifests or raw CRs checked straight into your own repo, and Argo CD doesn't care either way.

## Step 1: bootstrap a cluster

If you don't have a KubeAid-managed cluster yet, local K3D is the fastest way to follow along. Same workflow as a production cloud cluster, just on your laptop:

```bash
curl -fsSL https://raw.githubusercontent.com/Obmondo/ClusterAid/main/scripts/install.sh | sh

clusteraid config generate
# Interactive prompt: cluster name, platform (local K3D, AWS, Azure, Hetzner, bare metal)

clusteraid cluster bootstrap --cluster-name <cluster>
```

That last step pivots Cluster API into the new cluster and installs Argo CD, pointed at a `kubeaid-config` repo it generated for you under `~/.config/clusteraid/<cluster>/configs`. If you already run a cluster this way, skip straight to step 2.

## Step 2: add OpenEverest as an Argo CD Application

In your `kubeaid-config` repo, each addon is a `values-<app>.yaml` plus an Argo CD `Application` template, following KubeAid's own app-of-apps layout. KubeAid vendors OpenEverest as `argocd-helm-charts/everest` as of release 41.1.0, so point the `Application` at that path in the KubeAid repo, the same way you would for any other KubeAid-managed addon:

```yaml
# templates/openeverest.yaml
apiVersion: argoproj.io/v1alpha1
kind: Application
metadata:
  name: openeverest
  namespace: argocd
spec:
  project: default
  destination:
    namespace: everest-system
    server: https://kubernetes.default.svc
  source:
    repoURL: https://github.com/Obmondo/KubeAid.git
    path: argocd-helm-charts/everest
    targetRevision: 41.1.0
    helm:
      valueFiles:
        - $values/values-openeverest.yaml
  syncPolicy:
    syncOptions:
      - CreateNamespace=true
      - ServerSideApply=true
```

```yaml
# values-openeverest.yaml — nested under everest: since the wrapper chart's
# dependency is also named everest
everest:
  dbNamespace:
    postgresql: true
    pxc: false
    psmdb: false
```

That `dbNamespace` block is the same switch you'd pass as `--set dbNamespace.postgresql=true` on the command line. It decides which Percona operators (PostgreSQL, PXC, or MongoDB) OpenEverest installs alongside itself, in the `everest` DB namespace it creates. Turn on only what you're actually going to run.

Commit both files, open a PR, merge, and Argo CD picks it up on its next sync. No one ran `helm install` by hand, and the exact chart version and values are sitting in `git log` for the next person to read.

<img src="merged-pr.jpg" alt="GitHub pull request for the kubeaid-config repo, showing the openeverest.yaml and values-openeverest.yaml files merged into main" style="max-width: 720px; width: 100%; height: auto;">

That `syncOptions` block isn't boilerplate. Both lines came from a real failure on a first install:

- KubeAid's `argocd-helm-charts/everest` wrapper chart turns off OpenEverest's pre-upgrade preflight check by default (`everest.upgrade.preflightChecks: false`). That check looks for an existing deployment and fails on a brand-new cluster, since there's nothing to upgrade yet. Real Helm only runs `pre-upgrade` hooks on `helm upgrade`, never on the first `helm install`, but Argo CD doesn't make that distinction and runs every Helm-hook-annotated resource on every sync. (An earlier attempt at a plain `syncPolicy.syncStrategy.apply: {}` field to skip hooks doesn't work: it isn't a field the `Application` CRD declares, so it's silently dropped on every normal sync, and it breaks server-side apply outright with `field not declared in schema`.)
- `ServerSideApply=true`: the operator-lifecycle-manager CRD this chart installs (`clusterserviceversions.operators.coreos.com`) is too large for `kubectl`'s client-side apply, which stores the previous config in a `last-applied-configuration` annotation capped at 262144 bytes. Server-side apply doesn't use that annotation.

Two more fixes belong in `argocd-cm`, not the Application itself:

- Argo CD has no built-in health check for VictoriaMetrics' CRDs (`VMServiceScrape`, `VMRule`, `VMNodeScrape`, `VMPodScrape`) or OLM's `Subscription` kind, so any Application using them (`kube-prometheus` and `openeverest` both do) shows `Progressing` forever even once everything is actually up. Add a trivial Lua health check for each.
- OpenEverest's chart also renders a handful of `PodSchedulingPolicy` objects as post-install Helm hooks, but `everest-operator` owns and continuously reconciles those same objects itself once it's running, so Argo CD's hook-cleanup and the operator's reconciliation fight over them forever. Exclude the kind from Argo CD entirely and hand it fully to the operator, which is what happens in practice anyway.

```yaml
# values-argocd.yaml — nested under argo-cd.configs.cm since the wrapper
# chart and its argo-cd dependency share that name
argo-cd:
  configs:
    cm:
      resource.customizations.health.operator.victoriametrics.com_VMServiceScrape: |
        hs = {}
        hs.status = "Healthy"
        return hs
      # ...same for VMRule, VMNodeScrape, VMPodScrape, and
      # operators.coreos.com_Subscription
      resource.exclusions: |
        - apiGroups:
            - everest.percona.com
          kinds:
            - PodSchedulingPolicy
          clusters:
            - "*"
```

## Step 3: check it came up

```bash
kubectl get pods -n everest-system
kubectl get dbengine -n everest
```

<img src="argocd-dashboard.jpg" alt="Argo CD applications dashboard showing all seven apps Healthy and Synced, including openeverest" style="max-width: 720px; width: 100%; height: auto;">

Each `dbengine` you turned on in `values-openeverest.yaml` should move to `installed` (the rest stay `not installed`, since their operators were never requested). If one sticks on `installing`, check the operator's logs for calls to Percona's Version Service (`check.percona.com`) failing. That's almost always cluster DNS forwarding to a broken upstream resolver, not an OpenEverest problem.

From here, provisioning a database is the same `DatabaseCluster` custom resource either way. GitOps only changed how the platform got onto the cluster. The [OpenEverest docs](https://github.com/openeverest/openeverest) already cover using it well.
