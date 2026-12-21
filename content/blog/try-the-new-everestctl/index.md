---
title: "Try the new everestctl: manage OpenEverest v2 from your terminal"
date: 2026-12-22T05:00:00
draft: false
image:
    url: images/cover.png
    attribution:
authors:
  - vijetapriya47
tags:
  - everestctl
  - cli
  - mongodb
  - kubernetes
  - databases
  - tutorial
  - k3d
summary: 
  OpenEverest v2 has a new command-line tool, and it isn't released yet. This walkthrough builds it from source and shows how to use it from your terminal, with MongoDB as the example database: create an instance, watch it, change it and delete it. It also covers every v2 command, so you can try it before it ships and tell us what to fix.
---

This walkthrough shows how to use the new `everestctl` to manage OpenEverest v2 entirely from your terminal. It runs on a local Kubernetes cluster, and uses MongoDB as the example database. By the end you'll have built the CLI from source, logged in, and created, watched, changed and deleted an instance. You'll also have a map of every command the v2 CLI has.

A note before we start: **the v2 `everestctl` is not released yet.** OpenEverest v2 is in Alpha, and no release so far has shipped a binary for it. That's exactly why this post exists. Commands and flags can still change, and if something here is confusing or broken, now is when it can be fixed. [Tell us what you find](#9-tell-us-what-you-find) says how.

If you've read earlier OpenEverest tutorials, such as [running OpenEverest on your laptop](https://openeverest.io/blog/running-openeverest-on-my-laptop/) or [on GKE](https://openeverest.io/blog/running-openeverest-on-gke/), you've seen `everestctl install` and the UI. That's the 1.x CLI. The commands below are new.

You'll need a machine with *Docker and at least 8 GB of memory for it*, and a *basic understanding of Kubernetes*.

**In this guide:**

- [Prerequisites](#prerequisites)
- [Create a cluster](#1-create-a-cluster)
- [Install OpenEverest and the MongoDB provider](#2-install-openeverest-and-the-mongodb-provider)
- [Build everestctl](#3-build-everestctl)
- [Log in](#4-log-in)
- [Create a MongoDB instance](#5-create-a-mongodb-instance)
  - [Watch it come up](#watch-it-come-up)
  - [Connect to it](#connect-to-it)
- [Change it](#6-change-it)
- [Delete it](#7-delete-it)
- [Every v2 command](#8-every-v2-command)
- [Tell us what you find](#9-tell-us-what-you-find)
- [Cleanup](#10-cleanup)

## Prerequisites

You'll need the following tools installed:

- **[Docker](https://docs.docker.com/get-docker/)** - runs the local cluster
- **[k3d](https://k3d.io/#installation)** 5 or later - creates Kubernetes clusters inside Docker. Any other Kubernetes cluster works too, if it has three nodes that can run pods and a default StorageClass: see [Using another cluster](#using-another-cluster)
- **[kubectl](https://kubernetes.io/docs/tasks/tools/)** - to interact with your Kubernetes cluster
- **[Helm](https://helm.sh/docs/intro/install/)** 3 - installs OpenEverest and the MongoDB provider
- **[Go](https://go.dev/dl/)** and **git** - to build `everestctl` from source. The repository asks for Go 1.27.1; a recent older Go downloads it for you on the first build.

A quick sanity check to see if everything is installed correctly:

```bash
docker version
k3d version
kubectl version --client
helm version
go version
Client: Docker Engine - Community
 Version:           29.10.0
...
k3d version v5.9.0
k3s version v1.35.5-k3s1 (default)
Client Version: v1.37.3
Kustomize Version: v5.8.1
version.BuildInfo{Version:"v3.22.1", GitCommit:"d6c1a0e4027caa6abc7892e7ea9f0cda7447baa3", GitTreeState:"clean", GoVersion:"go1.26.9"}
go version go1.27.1 linux/amd64
```

---

## 1. Create a cluster

This creates a cluster with three nodes. MongoDB puts each member of a replica set on a different node by default, so three members need three nodes.

```bash
k3d cluster create openeverest \
  --agents 2 \
  --image rancher/k3s:v1.37.1-k3s1
INFO[0000] Prep: Network
...
INFO[0031] Cluster 'openeverest' created successfully!
INFO[0031] You can now use it like this:
kubectl cluster-info
```

Confirm all three nodes are up:

```bash
kubectl get nodes
NAME                       STATUS   ROLES           AGE   VERSION
k3d-openeverest-agent-0    Ready    <none>          8s    v1.37.1+k3s1
k3d-openeverest-agent-1    Ready    <none>          8s    v1.37.1+k3s1
k3d-openeverest-server-0   Ready    control-plane   11s   v1.37.1+k3s1
```

#### Using another cluster

k3d is just the quickest way to get a cluster on your laptop. Nothing after this step depends on it, so you can use kind, minikube, an existing k3s cluster or a managed cluster (EKS, GKE, AKS) instead. It needs:

- *Three nodes that can run pods*, one for each replica set member.
- *A default StorageClass*, for the members' volumes. Check with `kubectl get storageclass`: one should be marked `(default)`.

With [kind](https://kind.sigs.k8s.io/), for example, use three workers. kind doesn't run pods on its control-plane node, so a control plane and two workers would leave one member `Pending`:

```bash
cat <<EOF | kind create cluster --name openeverest --config -
kind: Cluster
apiVersion: kind.x-k8s.io/v1alpha4
nodes:
  - role: control-plane
  - role: worker
  - role: worker
  - role: worker
EOF
```

## 2. Install OpenEverest and the MongoDB provider

OpenEverest v2 is installed with Helm. Set your own admin password at install time with `server.initialAdminPassword`, so you don't have to dig it out of a Secret later:

```bash
helm repo add openeverest https://openeverest.github.io/helm-charts/
helm repo update
helm install everest-core openeverest/openeverest \
  --version 2.0.0-alpha.2 \
  --namespace everest-system \
  --create-namespace \
  --set server.initialAdminPassword=<choose-a-password>
"openeverest" has been added to your repositories
...
NAME: everest-core
LAST DEPLOYED: Sun Dec 20 20:41:28 2026
NAMESPACE: everest-system
STATUS: deployed
REVISION: 1
TEST SUITE: None
NOTES:
Thank you for installing OpenEverest (v2.0.0-alpha.2)!
...
See other providers and plugins on the website https://openeverest.io/extensions/ or in the web UI.
```

> ***Note:*** Setting a password is optional. If you leave `server.initialAdminPassword` out, the chart generates a random one. Once you've built the CLI in step 3, `everestctl accounts initial-admin-password` prints it.

> ***Important!*** Keep `--version`. Without it, Helm installs the latest stable release, which is OpenEverest 1.x.

Wait until the pods are running:

```bash
kubectl get pods -n everest-system
NAME                                       READY   STATUS    RESTARTS   AGE
everest-controller-9dd7ffb66-5jzqd         1/1     Running   0          53s
everest-controller-9dd7ffb66-6m4lx         1/1     Running   0          53s
everest-core-plugin-hub-7f5b79d475-c9n2c   1/1     Running   0          53s
everest-server-85458d5d5f-qpf9j            1/1     Running   0          53s
```

OpenEverest core doesn't run any database by itself. Each technology comes from a [Provider](https://openeverest.io/docs/next/extend/providers/). Install the MongoDB one. Its chart also installs the Percona Operator for MongoDB, which does the actual work:

```bash
helm install provider-percona-server-mongodb \
  oci://ghcr.io/openeverest/charts/provider-percona-server-mongodb \
  --version 0.7.0 \
  --namespace everest-system
Pulled: ghcr.io/openeverest/charts/provider-percona-server-mongodb:0.7.0
Digest: sha256:cbeeb2d7ecbff313f3d19cee0706e447fcdb0f84d06a7e8b53f7a8330e56bdb1
NAME: provider-percona-server-mongodb
LAST DEPLOYED: Sun Dec 20 20:42:28 2026
NAMESPACE: everest-system
STATUS: deployed
REVISION: 1
TEST SUITE: None
NOTES:
1. Get the application URL by running these commands:
  kubectl --namespace everest-system port-forward svc/provider-percona-server-mongodb 8082:8082
  echo "Visit http://127.0.0.1:8082/schema to access the provider schema endpoint"

2. The Provider custom resource "percona-server-mongodb" has been created.
   Verify it with: kubectl get providers.core.openeverest.io percona-server-mongodb
3. InstancePresets have been installed.
   List them with: kubectl get instancepresets.core.openeverest.io

NOTE: Ensure that the following prerequisites are installed in your cluster:
  - OpenEverest CRDs (Instances, Providers, MonitoringClasses, MonitoringDestinations, MonitoringBindings)
  - Percona Server MongoDB Operator (v1.21.1+)
```

Finally, create a namespace for your databases:

```bash
kubectl create namespace demo
```

## 3. Build everestctl

Since there's no v2 binary to download yet, build it from the `main` branch:

```bash
git clone https://github.com/openeverest/openeverest.git
cd openeverest
make build-cli
go tool helm repo add openeverest https://openeverest.github.io/helm-charts/
...
Building Everest CLI for linux/amd64 with CGO_ENABLED=0
...
github.com/openeverest/openeverest/v2/cmd/cli
```

That writes the binary to `bin/everestctl`. `make build-cli` first registers the OpenEverest Helm repository, so it needs network access. If that step fails, `go build -o bin/everestctl ./cmd/cli` builds the same binary.

Put it on your `PATH` for this terminal and check you're running your build:

```bash
export PATH="$PWD/bin:$PATH"
everestctl --help
```

![everestctl_help.png](images/everestctl_help.png)

You should see `auth`, `instance`, `provider`, `backup`, `restore`, `backup-storage` and `backup-class` in the list.

> ***Note:*** If you installed `everestctl` with Homebrew for an earlier tutorial, that's the 1.x binary, and it has no `instance` command. `which everestctl` shows which one your shell picks.

## 4. Log in

The v2 commands talk to the OpenEverest API, not straight to Kubernetes, so first make the API reachable. Port-forward it (leave this terminal running):

```bash
kubectl port-forward svc/everest 8080:8080 -n everest-system
```

Open a second terminal for the rest of this guide. The `PATH` change from step 3 only applies to the terminal you ran it in, so go to the `openeverest` folder you cloned and run it again:

```bash
export PATH="$PWD/bin:$PATH"
```

Now log in as `admin`. Leave out `--password`, and the CLI asks for it, which keeps it out of your shell history:

```bash
everestctl auth login --server http://localhost:8080 --username admin
✅ Logged in to http://localhost:8080 as admin
```

Check that the MongoDB provider is there:

```bash
everestctl provider list
NAME                    AGE
percona-server-mongodb  43s
```

The name in this list, `percona-server-mongodb`, is the provider's name, not the Helm chart's.

The provider also installs **presets**: ready-made settings for an instance, such as how many members it has and how much CPU, memory and storage each gets. List them:

```bash
kubectl get clusterinstancepresets
NAME               AGE
psmdb-replicaset   43s
psmdb-sharded      43s
```

<details>
  <summary>Not logged in?</summary>

  If you run any instance command before logging in, it stops with:

  > ❌ no active context found in config — run 'everestctl auth login' first
</details>

<details>
  <summary>Forgot the password?</summary>

  These commands use your kubeconfig, so they work without logging in. If you haven't changed the password since installing, this prints it:

  ```bash
  everestctl accounts initial-admin-password
  ```

  If you have changed it, set a new one. Leave out `--new-password`, and the CLI asks for it:

  ```bash
  everestctl accounts set-password --username admin
  ```
</details>

## 5. Create a MongoDB instance

Create the instance from the `psmdb-replicaset` preset. To see what would be sent first, use `--dry-run=client`. It prints the instance and sends nothing:

```bash
everestctl instance create \
  --name my-mongo \
  --namespace demo \
  --clusterpreset psmdb-replicaset \
  --version 7.0.43 \
  --set components.engine.resources.limits.memory=1Gi \
  --dry-run=client
ℹ️  Dry run for instance "my-mongo", nothing sent
metadata:
    annotations:
        openeverest.io/cluster-instance-preset: psmdb-replicaset
    name: my-mongo
spec:
    components:
        engine:
            replicas: 3
            resources:
                limits:
                    cpu: "1"
                    memory: 1Gi
            schedulingPolicy:
                affinity:
                    podAntiAffinity:
                        preferredDuringSchedulingIgnoredDuringExecution:
                            - podAffinityTerm:
                                topologyKey: kubernetes.io/hostname
                              weight: 1
            service:
                serviceType: ClusterIP
            storage:
                size: 25Gi
    deletionPolicy: Cascade
    providerRef:
        name: percona-server-mongodb
    topology:
        type: replicaSet
    version: 7.0.43
```

Now create it for real. `--wait` blocks until the instance is ready:

```bash
everestctl instance create \
  --name my-mongo \
  --namespace demo \
  --clusterpreset psmdb-replicaset \
  --version 7.0.43 \
  --set components.engine.resources.limits.memory=1Gi \
  --wait
```

![instance_create.png](images/instance_create.png)

Here's what `--wait` is waiting for. The status goes through these steps, as in the output above:

<div class="ectl-wait" role="img" aria-label="The status goes from Creating, to engine 0, 1 and 2 of 3 ready, to Up and Applying changes with 3 of 3 ready, and finally to Up and Ready.">
  <div class="ectl-wait__members">
    <span class="ectl-wait__dot ectl-wait__dot--1"></span>
    <span class="ectl-wait__dot ectl-wait__dot--2"></span>
    <span class="ectl-wait__dot ectl-wait__dot--3"></span>
  </div>
  <div class="ectl-wait__status">
    <span>Creating</span>
    <span>Creating (engine 0/3 ready)</span>
    <span>Creating (engine 1/3 ready)</span>
    <span>Creating (engine 2/3 ready)</span>
    <span>Up · Applying changes (engine 3/3 ready)</span>
    <span class="ectl-wait__done">✅ Up · Ready</span>
  </div>
</div>

The preset makes a replica set with three members, each with 1 CPU, 4 GiB of memory and 25 GiB of storage. The first time takes a few minutes while each node downloads the images. After that, it took about a minute.

Why the `--set`? The preset is sized for a real server. Kubernetes reserves each member's full 4 GiB on a node, so three members need 12 GiB, more than the 8 GB this guide asks you to give Docker. The members that don't fit stay `Pending`. `--set` overrides that one value and keeps the rest of the preset, so each member gets 1 GiB and all three fit.

`--wait` is made for scripts. Its exit code says what happened:

<div class="ectl-table-wrap">

| Exit code | Meaning |
|---|---|
| `0` | Ready |
| `1` | Anything else: the instance won't become ready without intervention, it was deleted, or the command itself failed |
| `124` | `--timeout` passed (default `10m`), the same code as `timeout(1)` |
| `130` | You pressed Ctrl-C |

</div>

Ctrl-C only stops the waiting. The instance keeps provisioning.

> ***Note:*** `--version 7.0.43` replaces the preset's MongoDB 8.0.32, which refuses to start on Linux kernel 6.19 and newer ([SERVER-136848](https://jira.mongodb.org/browse/SERVER-136848)). Your cluster's nodes use the kernel Docker runs on. If that's older than 6.19, you can leave `--version` out. The preset itself is needed because `--provider percona-server-mongodb` on its own doesn't work yet: it sends no component settings, and the MongoDB provider rejects the instance. Use a preset, or give every setting yourself with `--set` or `-f`.

`--clusterpreset <name>` uses a cluster-wide preset, and `--preset <name>` one that lives in a single namespace. Your team can add its own. Anything you pass with `--version`, `--set` or `-f` overrides the preset's value.

#### Watch it come up

```bash
everestctl instance list --namespace demo
NAME      NAMESPACE  PROVIDER                VERSION  STATUS  AVAILABLE  AGE
my-mongo  demo       percona-server-mongodb  7.0.43   Ready   Yes        1m
```

`instance status` shows one status word, the version and a ready count per component, then any problems, checks and conditions:

```bash
everestctl instance status --name my-mongo --namespace demo
```

![instance_status.png](images/instance_status.png)

Add `--watch` (or `-w`) to keep it refreshing until you press Ctrl-C.

Everything the CLI creates is an ordinary Kubernetes resource, so `kubectl` sees it too, with the same status word:

```bash
kubectl get instances -n demo
NAME       PROVIDER                 VERSION   AVAILABLE   STATUS   AGE
my-mongo   percona-server-mongodb   7.0.43    True        Ready    62s
```

And so does the UI. Open [http://localhost:8080](http://localhost:8080) while the port-forward is running, and log in as `admin` with the password you chose in step 2:

![ui_instance.png](images/ui_instance.png)

Click the instance to see its details, including its connection details, resources and backups:

![ui_instance_detail.png](images/ui_instance_detail.png)

#### Connect to it

OpenEverest keeps the connection details in a Secret named `<instance>-conn`. To print the connection URI:

```bash
kubectl get secret my-mongo-conn -n demo -o jsonpath='{.data.uri}' | base64 --decode
```

The Secret also has `host`, `port`, `username` and `password` keys.

## 6. Change it

Give the MongoDB members more memory. Preview the change first: `--dry-run=client` prints each field it would change, from the old value to the new one.

```bash
everestctl instance update --name my-mongo --namespace demo \
  --set components.engine.resources.limits.memory=2Gi --dry-run=client
```

![instance_update_dry_run.png](images/instance_update_dry_run.png)

Then apply it:

```bash
everestctl instance update --name my-mongo --namespace demo \
  --set components.engine.resources.limits.memory=2Gi
✅ Instance "my-mongo" updated in namespace "demo"
```

`update` sends only the fields you name, as a JSON Merge Patch. Everything else keeps its current value, so you can't accidentally overwrite a change someone else made. `-f values.yaml` works too, for bigger changes.

> ***Note:*** On a three-node cluster, keep `replicas` at three or fewer. Extra members have no node of their own, and their pods stay `Pending`.

## 7. Delete it

```bash
everestctl instance delete --name my-mongo --namespace demo
```

![instance_delete.png](images/instance_delete.png)

Because a delete can't be undone, the command asks you to type the instance name back. In a script, pass `--yes`, and add `--wait` to block until the instance is gone. Its pods and volumes can take a little longer to disappear:

```bash
everestctl instance delete --name my-mongo --namespace demo --yes --wait
```

Without a terminal, a delete without `--yes` fails straight away instead of hanging on a prompt nobody can answer.

## 8. Every v2 command

The walkthrough used about half of the CLI. `everestctl` reaches your cluster in one of two ways:

- **Through the OpenEverest API**, after `auth login`. These commands ignore your kubeconfig.
- **Through your kubeconfig**, like `kubectl`, with no login.

<div class="ectl-paths" role="img" aria-label="Commands that use the API go from everestctl to the OpenEverest server, which talks to your cluster, after auth login. Commands that use your kubeconfig go from everestctl straight to your cluster, like kubectl.">
  <div class="ectl-paths__row">
    <span class="ectl-paths__node">everestctl</span>
    <span class="ectl-paths__arrow">after <code>auth login</code></span>
    <span class="ectl-paths__node ectl-paths__node--api">OpenEverest API</span>
    <span class="ectl-paths__arrow"></span>
    <span class="ectl-paths__node">your cluster</span>
  </div>
  <div class="ectl-paths__row">
    <span class="ectl-paths__node">everestctl</span>
    <span class="ectl-paths__arrow ectl-paths__arrow--long">your kubeconfig, like <code>kubectl</code></span>
    <span class="ectl-paths__node">your cluster</span>
  </div>
</div>

**Through the API (log in first):**

<div class="ectl-table-wrap">

| Command | What it does |
|---|---|
| `everestctl auth login` / `logout` | Log in to, or out of, an OpenEverest server |
| `everestctl provider list` | List providers |
| `everestctl instance create` / `list` / `status` / `update` / `delete` | Manage instances |
| `everestctl backup-class list` | List backup classes |
| `everestctl backup-storage create` / `list` / `update` / `delete` | Manage where backups go, such as an S3 bucket |
| `everestctl backup create` / `list` / `delete` | On-demand backups of an instance |
| `everestctl restore create` / `list` / `delete` | Restore an instance from a backup |

</div>

**Through your kubeconfig:**

<div class="ectl-table-wrap">

| Command | What it does |
|---|---|
| `everestctl accounts initial-admin-password` / `list` / `create` / `set-password` / `delete` / `reset-jwt-keys` | Built-in users |
| `everestctl settings oidc configure` | Single sign-on |
| `everestctl settings rbac validate` / `can` | Check RBAC policies |
| `everestctl extension list` / `install` / `uninstall` / `run` | Plugins from the Plugin Hub |

</div>

Short names: `provider` → `prov`, `backup-storage` → `bs`, `backup-class` → `bc`, `list` → `ls`. Add `-o json` or `-o yaml` to any command for machine-readable output, and `--help` for examples.

> ***Important!*** Leave these alone on OpenEverest v2: `namespaces` and `status` still target OpenEverest 1.x.

For backups, see the next post, [Backups from your terminal with the new everestctl](https://openeverest.io/blog/everestctl-backups/). It sets up an S3 bucket in your cluster, then backs up and restores the database with `backup-storage`, `backup` and `restore`.

<details>
  <summary>Errors you might hit</summary>

  Names always go in a flag. Passing one as a bare argument fails:

  > unknown command "my-mongo" for "everestctl instance status"

  `--timeout` only works together with `--wait`:

  > ❌ --timeout is only valid together with --wait
</details>

## 9. Tell us what you find

This is a preview, so your reports are the most useful thing you can send:

- **Something broke or behaved unexpectedly:** open a [bug report](https://github.com/openeverest/openeverest/issues/new/choose). Include the command, its full output, and the commit you built from (`git rev-parse --short HEAD` in your clone).
- **A command or flag is missing, or works in a way you didn't expect:** open a [feature request](https://github.com/openeverest/openeverest/issues/new/choose).
- **Not sure it's a bug:** ask in [#openeverest-users](https://cloud-native.slack.com/archives/C09RRGZL2UX) on the CNCF Slack.

I built most of these commands during my [LFX Mentorship](https://openeverest.io/mentorship/) with OpenEverest, mentored by Diogo Recharte. Others have improved them since:

- **Aditya Pimpalkar:** `-o/--output` ([#3642](https://github.com/openeverest/openeverest/pull/3642))
- **Diogo Recharte:** `--dry-run` ([#3544](https://github.com/openeverest/openeverest/pull/3544), [#3548](https://github.com/openeverest/openeverest/pull/3548)), the current status view ([#3652](https://github.com/openeverest/openeverest/pull/3652)) and the backup storage rework ([#3509](https://github.com/openeverest/openeverest/pull/3509))
- **Chi Fujii:** namespace and cluster-wide presets ([#3445](https://github.com/openeverest/openeverest/pull/3445))
- **Sergey Pronin:** volume snapshot backups ([#3753](https://github.com/openeverest/openeverest/pull/3753)) and the `extension` commands
- **Bhupesh:** the `-n` shorthand ([#2795](https://github.com/openeverest/openeverest/pull/2795))

## 10. Cleanup

Delete the cluster and everything in it:

```bash
k3d cluster delete openeverest
```

If you used kind, run `kind delete cluster --name openeverest` instead. On any other cluster, uninstall the Helm releases you installed in step 2.

## Join the Community

* **Contribute:** If you want to dive in, check out our [Good First Issues](https://github.com/orgs/openeverest/projects/2) and [repositories](https://github.com/openeverest).
* **Chat:** Join the conversation in the CNCF Slack (channel: [#openeverest-users](https://cloud-native.slack.com/archives/C09RRGZL2UX)).
* **Explore:** See how we're simplifying databases at [openeverest.io/#community](https://openeverest.io/#community).
<div style="display:flex;gap:12px;margin-top:24px;flex-wrap:wrap;">
  <a href="https://cloud-native.slack.com/archives/C09RRGZL2UX" target="_blank" rel="noopener noreferrer" style="display:inline-flex;align-items:center;gap:8px;background-color:#4A154B;color:#fff;text-decoration:none;padding:10px 20px;border-radius:6px;font-weight:600;font-size:15px;">
    Join Slack
  </a>
  <a href="https://github.com/openeverest/openeverest" target="_blank" rel="noopener noreferrer" style="display:inline-flex;align-items:center;gap:8px;background-color:#24292f;color:#fff;text-decoration:none;padding:10px 20px;border-radius:6px;font-weight:600;font-size:15px;">
    Star the Repo
  </a>
</div>

<style>
.ectl-table-wrap {
  margin: 1.4rem 0 1.8rem;
  overflow-x: auto;
  border: 1px solid #dce3ee;
  border-radius: .8rem;
  background: #fff;
  box-shadow: 0 5px 18px rgba(22, 22, 65, .05);
}
.ectl-table-wrap table {
  width: 100%;
  margin: 0;
  border-collapse: collapse;
  font-size: .92rem;
}
.ectl-table-wrap th,
.ectl-table-wrap td {
  padding: .8rem 1rem;
  border: 0;
  border-bottom: 1px solid #e5eaf1;
  text-align: left;
  vertical-align: top;
}
.ectl-table-wrap thead th {
  background: #161641;
  color: #fff;
  font-size: .75rem;
  letter-spacing: .04em;
  text-transform: uppercase;
}
.ectl-table-wrap tbody tr:nth-child(even) { background: #f8f9fc; }
.ectl-table-wrap tbody tr:last-child td { border-bottom: 0; }
.ectl-table-wrap tbody td:first-child { color: #161641; font-weight: 650; }
@media (max-width: 640px) {
  .ectl-table-wrap { margin-left: -1rem; margin-right: -1rem; border-left: 0; border-right: 0; border-radius: 0; }
}
.ectl-wait {
  display: flex;
  align-items: center;
  gap: 1.2rem;
  margin: 1.4rem 0 1.8rem;
  padding: 1rem 1.2rem;
  border-radius: .8rem;
  background: #161641;
  color: #fff;
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: .95rem;
}
.ectl-wait__members { display: flex; gap: .4rem; }
.ectl-wait__dot {
  width: 14px;
  height: 14px;
  border-radius: 50%;
  border: 2px solid #8b8fb8;
  animation: 12s infinite;
}
.ectl-wait__dot--1 { animation-name: ectl-dot1; }
.ectl-wait__dot--2 { animation-name: ectl-dot2; }
.ectl-wait__dot--3 { animation-name: ectl-dot3; }
@keyframes ectl-dot1 { 0%, 24.9% { background: transparent; border-color: #8b8fb8; } 25%, 100% { background: #0aa66e; border-color: #0aa66e; } }
@keyframes ectl-dot2 { 0%, 37.4% { background: transparent; border-color: #8b8fb8; } 37.5%, 100% { background: #0aa66e; border-color: #0aa66e; } }
@keyframes ectl-dot3 { 0%, 49.9% { background: transparent; border-color: #8b8fb8; } 50%, 100% { background: #0aa66e; border-color: #0aa66e; } }
.ectl-wait__status { display: grid; }
.ectl-wait__status span {
  grid-area: 1 / 1;
  opacity: 0;
  animation: ectl-step 12s infinite;
}
.ectl-wait__status span:nth-child(2) { animation-delay: 1.5s; }
.ectl-wait__status span:nth-child(3) { animation-delay: 3s; }
.ectl-wait__status span:nth-child(4) { animation-delay: 4.5s; }
.ectl-wait__status span:nth-child(5) { animation-delay: 6s; }
.ectl-wait__status span:nth-child(6) { animation: ectl-last 12s infinite; }
@keyframes ectl-step { 0%, 12.4% { opacity: 1; } 12.5%, 100% { opacity: 0; } }
@keyframes ectl-last { 0%, 62.4% { opacity: 0; } 62.5%, 100% { opacity: 1; } }
.ectl-wait__done { color: #7ee2b8; font-weight: 700; }
@media (prefers-reduced-motion: reduce) {
  .ectl-wait__dot, .ectl-wait__status span { animation: none; }
  .ectl-wait__dot { background: #0aa66e; border-color: #0aa66e; }
  .ectl-wait__status span:nth-child(6) { opacity: 1; }
}
.ectl-paths {
  display: flex;
  flex-direction: column;
  gap: .8rem;
  margin: 1.4rem 0 1.8rem;
  padding: 1rem;
  border: 1px solid #dce3ee;
  border-radius: .8rem;
  background: #fff;
  box-shadow: 0 5px 18px rgba(22, 22, 65, .05);
}
.ectl-paths__row { display: flex; align-items: center; }
.ectl-paths__node {
  flex: 0 0 auto;
  padding: .35rem .8rem;
  border-radius: .5rem;
  background: #eef1f6;
  color: #161641;
  font-weight: 700;
  font-size: .85rem;
}
.ectl-paths__node--api { background: #161641; color: #fff; }
.ectl-paths__arrow {
  position: relative;
  flex: 1 1 0;
  min-width: 2rem;
  margin: 0 .4rem;
  padding-bottom: .35rem;
  border-bottom: 2px solid #8b8fb8;
  color: #555;
  font-size: .75rem;
  text-align: center;
}
.ectl-paths__arrow::after {
  content: "";
  position: absolute;
  right: -2px;
  bottom: -6px;
  border: 5px solid transparent;
  border-left: 8px solid #8b8fb8;
}
.ectl-paths__arrow--long { flex-grow: 2.6; }
@media (max-width: 640px) {
  .ectl-paths { padding: .8rem .6rem; }
  .ectl-paths__node { flex-shrink: 1; min-width: 0; font-size: .72rem; padding: .3rem .4rem; text-align: center; }
  .ectl-paths__arrow { min-width: 1.4rem; margin: 0 .25rem; font-size: .62rem; }
}
</style>
