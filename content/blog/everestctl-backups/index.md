---
title: "Backups from your terminal with the new everestctl"
date: 2026-12-22T05:05:00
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
  - backups
  - kubernetes
  - tutorial
  - seaweedfs
summary: 
  Learn the backup commands of the new everestctl: set up backup storage, take a backup and restore it, all from your terminal. MongoDB is the example database.
---

This post shows how to handle backups from your terminal with the new `everestctl`. You'll use three groups of commands: `backup-storage` to tell OpenEverest where backups go, `backup` to take one, and `restore` to bring it back. MongoDB is just the example database here.

It picks up where [Try the new everestctl](https://openeverest.io/blog/try-the-new-everestctl/) left off. You have OpenEverest v2 and the MongoDB provider on a local cluster, and an `everestctl` you built from source. You'll give the database somewhere to keep its backups, take a backup, change the data, and restore it.

Here's how the pieces fit together, and which step sets up each one:

<div class="ectl-flow" role="img" aria-label="The my-mongo instance has three members, each with a backup agent. The agents copy backups to the S3 bucket named backups and read them back for a restore. The backup storage my-s3 tells OpenEverest where the bucket is.">
  <div class="ectl-flow__box">
    <div class="ectl-flow__title">Instance <code>my-mongo</code></div>
    <div class="ectl-flow__members">
      <span>member<em>+ backup agent</em></span>
      <span>member<em>+ backup agent</em></span>
      <span>member<em>+ backup agent</em></span>
    </div>
    <a class="ectl-flow__step" href="#2-create-a-mongodb-instance-with-some-data">Step 2</a> <a class="ectl-flow__step" href="#4-turn-on-backups-for-the-instance">Step 4 adds the agents</a>
  </div>
  <div class="ectl-flow__lanes">
    <div class="ectl-flow__lane ectl-flow__lane--out"><span class="ectl-flow__packet"></span></div>
    <a class="ectl-flow__label" href="#5-take-a-backup">backup →</a>
    <div class="ectl-flow__via">via backup storage <code>my-s3</code><br><a class="ectl-flow__step" href="#3-tell-openeverest-where-backups-go">Step 3</a></div>
    <a class="ectl-flow__label" href="#6-restore-it">← restore</a>
    <div class="ectl-flow__lane ectl-flow__lane--back"><span class="ectl-flow__packet"></span></div>
  </div>
  <div class="ectl-flow__box">
    <div class="ectl-flow__title">S3 bucket <code>backups</code></div>
    <div class="ectl-flow__bucket">SeaweedFS, in namespace <code>s3</code></div>
    <a class="ectl-flow__step" href="#1-run-an-s3-bucket-in-the-cluster">Step 1</a>
  </div>
</div>

Everything here was run on OpenEverest `2.0.0-alpha.2`, MongoDB provider `0.7.0` and `everestctl` built from `main` at `6955bb3e`. The v2 CLI isn't released yet, so commands can still change.

**In this guide:**

- [Before you start](#before-you-start)
- [Run an S3 bucket in the cluster](#1-run-an-s3-bucket-in-the-cluster)
- [Create a MongoDB instance with some data](#2-create-a-mongodb-instance-with-some-data)
- [Tell OpenEverest where backups go](#3-tell-openeverest-where-backups-go)
- [Turn on backups for the instance](#4-turn-on-backups-for-the-instance)
- [Take a backup](#5-take-a-backup)
- [Restore it](#6-restore-it)
- [Cleanup](#7-cleanup)

## Before you start

You'll need:

- The cluster, OpenEverest and MongoDB provider from [the first post](https://openeverest.io/blog/try-the-new-everestctl/), with the port-forward running and `everestctl auth login` done
- **[jq](https://jqlang.org/download/)**, for one workaround in step 4. Step 4 also shows a way without it.

## 1. Run an S3 bucket in the cluster

OpenEverest writes MongoDB backups to S3-compatible object storage. Instead of a cloud bucket, this runs [SeaweedFS](https://github.com/seaweedfs/seaweedfs) in its own namespace, so nothing leaves your laptop:

```bash
kubectl create namespace s3
namespace/s3 created
```

Generate a key pair for the bucket. Both values go in a file, `s3.env`, and you'll pass the same file to `everestctl` later:

```bash
cat > s3.env <<EOF
AWS_ACCESS_KEY_ID=$(openssl rand -hex 8)
AWS_SECRET_ACCESS_KEY=$(openssl rand -hex 16)
EOF
```

`s3.env` holds a password, so keep it out of Git and don't print it.

SeaweedFS reads its keys from a JSON file. Store it in a Secret:

```bash
. ./s3.env
kubectl create secret generic seaweedfs-s3 --namespace s3 \
  --from-literal=s3.json="{\"identities\":[{\"name\":\"admin\",\"credentials\":[{\"accessKey\":\"$AWS_ACCESS_KEY_ID\",\"secretKey\":\"$AWS_SECRET_ACCESS_KEY\"}],\"actions\":[\"Admin\",\"Read\",\"Write\",\"List\",\"Tagging\"]}]}"
secret/seaweedfs-s3 created
```

Save this as `seaweedfs.yaml`. It runs one SeaweedFS server with its S3 API on port 8333. The data lives in an `emptyDir`, so it's gone if the pod restarts: fine for trying things out, not for real backups.

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: seaweedfs
  namespace: s3
spec:
  selector:
    matchLabels:
      app: seaweedfs
  template:
    metadata:
      labels:
        app: seaweedfs
    spec:
      containers:
        - name: seaweedfs
          image: chrislusf/seaweedfs:4.58
          args: [server, -dir=/data, -s3, -s3.config=/etc/seaweedfs/s3.json]
          ports:
            - containerPort: 8333
          readinessProbe:
            tcpSocket:
              port: 8333
          volumeMounts:
            - name: data
              mountPath: /data
            - name: config
              mountPath: /etc/seaweedfs
      volumes:
        - name: data
          emptyDir: {}
        - name: config
          secret:
            secretName: seaweedfs-s3
---
apiVersion: v1
kind: Service
metadata:
  name: seaweedfs
  namespace: s3
spec:
  selector:
    app: seaweedfs
  ports:
    - port: 8333
```

Start it and wait until it's ready:

```bash
kubectl apply -f seaweedfs.yaml
deployment.apps/seaweedfs created
service/seaweedfs created
kubectl rollout status deployment/seaweedfs --namespace s3 --timeout=5m
Waiting for deployment "seaweedfs" rollout to finish: 0 of 1 updated replicas are available...
deployment "seaweedfs" successfully rolled out
```

Create a bucket called `backups`:

```bash
kubectl exec --namespace s3 deploy/seaweedfs -- sh -c "echo s3.bucket.create -name backups | weed shell"
create bucket under /buckets
created bucket backups
```

## 2. Create a MongoDB instance with some data

Use a new namespace, and the same preset as in the first post:

```bash
kubectl create namespace backup-demo
namespace/backup-demo created
everestctl instance create \
  --name my-mongo \
  --namespace backup-demo \
  --clusterpreset psmdb-replicaset \
  --version 7.0.43 \
  --set components.engine.resources.limits.memory=1Gi \
  --wait
ℹ️  Instance "my-mongo" created; waiting for it to become ready...
...
✅ Instance "my-mongo" is ready
```

Add one document, so you can see later what the restore brings back. `URI` holds the connection URI from the instance's Secret, and contains the password, so don't print it:

```bash
URI=$(kubectl get secret my-mongo-conn --namespace backup-demo -o jsonpath='{.data.uri}' | base64 --decode)
kubectl exec --namespace backup-demo my-mongo-rs0-0 -c mongod -- \
  mongosh "$URI" --quiet --eval 'db.getSiblingDB("shop").orders.insertOne({item: "book"})'
{
  acknowledged: true,
  insertedId: ObjectId('6b28d2e3a5d7910aea663f25')
}
```

## 3. Tell OpenEverest where backups go

A **backup storage** tells OpenEverest which bucket to use and how to log in to it. `--credentials-file` turns `s3.env` into a Secret, and the CLI never prints the values:

```bash
everestctl backup-storage create \
  --name my-s3 \
  --namespace backup-demo \
  --bucket backups \
  --region us-east-1 \
  --endpoint-url http://seaweedfs.s3.svc:8333 \
  --force-path-style \
  --credentials-file ./s3.env
✅ Secret "backup-storage-my-s3-credentials" created
✅ Backup storage "my-s3" created
```

`--force-path-style` puts the bucket name in the URL's path instead of its host name. Self-hosted stores like SeaweedFS need it: without it, the backup agent looks for a host called `backups.seaweedfs.s3.svc`, which doesn't exist. AWS S3 doesn't need it.

```bash
everestctl backup-storage list --namespace backup-demo
NAME   NAMESPACE    CLASS  BUCKET   AUTH       ACCEPTED  AGE  
my-s3  backup-demo  s3     backups  AccessKey  True      0s   
```

## 4. Turn on backups for the instance

Creating the backup storage isn't enough on its own. The instance has to **register** it, and turn on backups with the provider's backup class, `percona-backup-mongodb`. Without this step, a backup stays `Pending` forever.

Save this as `backup.yaml`:

```yaml
backup:
  enabled: true
  classRef:
    name: percona-backup-mongodb
  storages:
    - storageRef:
        name: my-s3
```

> ***Known issue:*** With MongoDB provider `0.7.0`, turning on backups makes each MongoDB member wait for a certificate Secret, `<instance>-pbm`, that nothing creates, so the first member to restart never comes back ([provider-percona-server-mongodb#204](https://github.com/openeverest/provider-percona-server-mongodb/issues/204)). Until it's fixed, create the Secret first, as a copy of the instance's internal certificate. Pick the tab for the tools you have:
>
> <div class="ectl-tabs">
> <input type="radio" name="ectl-pbm" id="ectl-pbm-jq" checked>
> <input type="radio" name="ectl-pbm" id="ectl-pbm-kubectl">
> <div class="ectl-tabs__nav"><label for="ectl-pbm-jq">With jq</label><label for="ectl-pbm-kubectl">kubectl only</label></div>
> <div class="ectl-tabs__panel ectl-tabs__panel--jq">
>
> ```bash
> kubectl get secret my-mongo-ssl-internal --namespace backup-demo -o json \
>   | jq '.metadata = {name: "my-mongo-pbm"}' \
>   | kubectl apply --namespace backup-demo -f -
> secret/my-mongo-pbm created
> ```
>
> </div>
> <div class="ectl-tabs__panel ectl-tabs__panel--kubectl">
>
> Copy each of the three files with `kubectl` alone. The `<(...)` keeps each file exactly as it is: with `$(...)` instead, the shell drops each file's last line break, and the backup agent then fails with `failed to find CERTIFICATE`.
>
> ```bash
> S="kubectl get secret my-mongo-ssl-internal --namespace backup-demo -o jsonpath"
> kubectl create secret generic my-mongo-pbm --namespace backup-demo \
>   --type=kubernetes.io/tls \
>   --from-file=ca.crt=<($S='{.data.ca\.crt}' | base64 --decode) \
>   --from-file=tls.crt=<($S='{.data.tls\.crt}' | base64 --decode) \
>   --from-file=tls.key=<($S='{.data.tls\.key}' | base64 --decode)
> secret/my-mongo-pbm created
> ```
>
> </div>
> </div>

Preview the change, then apply it. `update` sends only these fields and keeps the rest of the instance as it is:

```bash
everestctl instance update --name my-mongo --namespace backup-demo -f backup.yaml --dry-run=client
ℹ️  Dry run for instance "my-mongo", no changes written
  backup.classRef.name: <unset> -> percona-backup-mongodb
  backup.enabled: <unset> -> true
  backup.storages: <unset> -> [{"storageRef":{"name":"my-s3"}}]
everestctl instance update --name my-mongo --namespace backup-demo -f backup.yaml
✅ Instance "my-mongo" updated in namespace "backup-demo"
```

This restarts the members one at a time to add a backup agent to each of them.

## 5. Take a backup

```bash
everestctl backup create \
  --instance my-mongo \
  --namespace backup-demo \
  --class percona-backup-mongodb \
  --storage my-s3 \
  --wait
ℹ️  Backup "my-mongo-sgf2p" created; waiting for it to complete...
  -
  Pending
  Running
✅ Backup "my-mongo-sgf2p" completed
```

The backup waits for the members to finish restarting, so the first one took about two minutes. The name is made up from the instance name; pass `--name` to choose your own.

```bash
everestctl backup list --instance my-mongo --namespace backup-demo
NAME            NAMESPACE    INSTANCE  STORAGE  STATE      SIZE  AGE  
my-mongo-sgf2p  backup-demo  my-mongo  my-s3    Succeeded  -     1m   
```

The backup also shows up in the UI, on the instance's **Backups** tab. This screenshot is from another run, so the backup's name is different:

![ui_backups.png](images/ui_backups.png)

## 6. Restore it

Add a second document after the backup:

```bash
kubectl exec --namespace backup-demo my-mongo-rs0-0 -c mongod -- \
  mongosh "$URI" --quiet --eval 'db.getSiblingDB("shop").orders.insertOne({item: "lamp"})'
{
  acknowledged: true,
  insertedId: ObjectId('6b28d362e059f1e51d8d62c5')
}
kubectl exec --namespace backup-demo my-mongo-rs0-0 -c mongod -- \
  mongosh "$URI" --quiet --eval 'db.getSiblingDB("shop").orders.find({}, {_id: 0})'
[ { item: 'book' }, { item: 'lamp' } ]
```

Restore the backup into the same instance, using the name from `backup list`:

```bash
everestctl restore create \
  --instance my-mongo \
  --namespace backup-demo \
  --backup my-mongo-sgf2p \
  --wait
ℹ️  Restore "my-mongo-zhftl" created; waiting for it to complete...
  -
  Running
✅ Restore "my-mongo-zhftl" completed
```

The data is back to what it was at backup time. The book is there, and the lamp is gone:

```bash
kubectl exec --namespace backup-demo my-mongo-rs0-0 -c mongod -- \
  mongosh "$URI" --quiet --eval 'db.getSiblingDB("shop").orders.find({}, {_id: 0})'
[ { item: 'book' } ]
```

```bash
everestctl restore list --instance my-mongo --namespace backup-demo
NAME            NAMESPACE    INSTANCE  BACKUP          STATE      AGE  
my-mongo-zhftl  backup-demo  my-mongo  my-mongo-sgf2p  Succeeded  18s  
```

## 7. Cleanup

Deleting the instance also deletes its backups and restores. That's the `Cascade` deletion policy, the default:

```bash
everestctl instance delete --name my-mongo --namespace backup-demo --yes --wait
ℹ️  Instance "my-mongo" deletion requested; waiting for it to be fully removed...
  Deleting (engine 3/3 ready)
✅ Instance "my-mongo" is deleted
everestctl backup list --instance my-mongo --namespace backup-demo
NAME  NAMESPACE  INSTANCE  STORAGE  STATE  SIZE  AGE  
```

Then delete the backup storage and both namespaces:

```bash
everestctl backup-storage delete --name my-s3 --namespace backup-demo --yes --wait
ℹ️  Backup storage "my-s3" deletion requested; waiting for it to be fully removed...
  backup storage still exists — likely referenced by an Instance or Backup
✅ Backup storage "my-s3" is deleted
kubectl delete namespace backup-demo s3
namespace "backup-demo" deleted
namespace "s3" deleted
```

A backup storage can't be deleted while an instance or backup still uses it. The `still exists` line shows `--wait` waiting until nothing did.

Finally, delete `s3.env`.

## Tell us what you find

Backups in the v2 CLI are new, so reports help: open a [bug report](https://github.com/openeverest/openeverest/issues/new/choose) with the command, its full output and the commit you built from, or ask in [#openeverest-users](https://cloud-native.slack.com/archives/C09RRGZL2UX) on the CNCF Slack.

## Join the Community

* **Contribute:** If you want to dive in, check out our [Good First Issues](https://github.com/orgs/openeverest/projects/2) and [repositories](https://github.com/openeverest).
* **Chat:** Join the conversation in the CNCF Slack (channel: [#openeverest-users](https://cloud-native.slack.com/archives/C09RRGZL2UX)).
* **Explore:** See how we're simplifying databases at [openeverest.io/#community](https://openeverest.io/#community).

<style>
.ectl-flow {
  display: grid;
  grid-template-columns: 1fr minmax(150px, .8fr) 1fr;
  align-items: center;
  gap: 1rem;
  margin: 1.4rem 0 1.8rem;
}
.ectl-flow__box {
  padding: 1rem;
  border: 1px solid #dce3ee;
  border-radius: .8rem;
  background: #fff;
  box-shadow: 0 5px 18px rgba(22, 22, 65, .05);
  text-align: center;
}
.ectl-flow__title { font-weight: 700; color: #161641; margin-bottom: .6rem; }
.ectl-flow__members { display: flex; gap: .4rem; justify-content: center; margin-bottom: .6rem; }
.ectl-flow__members span {
  display: flex;
  flex-direction: column;
  padding: .4rem .5rem;
  border-radius: .5rem;
  background: #eef1f6;
  font-size: .8rem;
}
.ectl-flow__members em { font-style: normal; font-size: .7rem; color: #0a7d55; }
.ectl-flow__bucket { padding: .9rem .5rem; margin-bottom: .6rem; border-radius: .5rem; background: #eef1f6; font-size: .85rem; }
.ectl-flow__step {
  display: inline-block;
  margin: .15rem;
  padding: .1rem .5rem;
  border-radius: 1rem;
  background: #161641;
  color: #fff !important;
  font-size: .72rem;
  text-decoration: none !important;
}
.ectl-flow__lanes { display: flex; flex-direction: column; align-items: center; gap: .3rem; text-align: center; font-size: .8rem; }
.ectl-flow__label { font-weight: 700; color: #161641 !important; text-decoration: none !important; }
.ectl-flow__via { color: #555; margin: .3rem 0; }
.ectl-flow__lane { position: relative; width: 100%; height: 4px; border-radius: 2px; background: #dce3ee; overflow: hidden; }
.ectl-flow__packet {
  position: absolute;
  top: 0;
  width: 30%;
  height: 100%;
  border-radius: 2px;
  background: #0aa66e;
}
.ectl-flow__lane--out .ectl-flow__packet { animation: ectl-out 2.4s linear infinite; }
.ectl-flow__lane--back .ectl-flow__packet { background: #3b82f6; animation: ectl-back 2.4s linear infinite; }
@keyframes ectl-out { from { left: -30%; } to { left: 100%; } }
@keyframes ectl-back { from { left: 100%; } to { left: -30%; } }
@media (max-width: 640px) {
  .ectl-flow { grid-template-columns: 1fr; }
  .ectl-flow__lane { width: 60%; }
}
@media (prefers-reduced-motion: reduce) {
  .ectl-flow__packet { animation: none; left: 35%; }
}
.ectl-tabs > input { position: absolute; opacity: 0; pointer-events: none; }
.ectl-tabs__nav { display: flex; gap: .3rem; margin: .6rem 0; }
.ectl-tabs__nav label {
  padding: .3rem .8rem;
  border: 1px solid #dce3ee;
  border-radius: .5rem;
  background: #fff;
  cursor: pointer;
  font-size: .85rem;
}
.ectl-tabs__panel { display: none; }
#ectl-pbm-jq:checked ~ .ectl-tabs__panel--jq,
#ectl-pbm-kubectl:checked ~ .ectl-tabs__panel--kubectl { display: block; }
#ectl-pbm-jq:checked ~ .ectl-tabs__nav label[for="ectl-pbm-jq"],
#ectl-pbm-kubectl:checked ~ .ectl-tabs__nav label[for="ectl-pbm-kubectl"] { background: #161641; border-color: #161641; color: #fff; }
.ectl-tabs > input:focus-visible ~ .ectl-tabs__nav label { outline: 2px solid #3b82f6; outline-offset: 2px; }
</style>
