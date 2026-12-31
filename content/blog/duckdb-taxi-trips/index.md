---
title: "7.4 Million Taxi Trips in DuckDB on Kubernetes"
date: 2026-12-31T12:00:00+03:00
draft: false
image:
  url: images/join.png
  attribution:
authors:
  - spron-in
tags:
  - duckdb
  - ducklake
  - analytics
  - kubernetes
summary: One month of New York taxi data, a lookup table from PostgreSQL, and a scheduled daily summary, on DuckDB and DuckLake managed by OpenEverest.
---

You have a file with a few million rows and a lookup table in PostgreSQL. You
want to join them, fix the bad data, and keep a summary up to date, without
running a warehouse or loading analytics queries onto your production database.

We did exactly that with DuckDB and DuckLake on OpenEverest, using one month of
New York yellow taxi trips. This is what it looked like, from an empty lake to a
scheduled job, including what it does not do yet.

## What you need

- A Kubernetes cluster with
  [OpenEverest 2.0.0](https://openeverest.io/docs/2.0/quick-install/). We used three
  4 vCPU, 8 GB nodes on Linode Kubernetes Engine.
- [cert-manager](https://cert-manager.io/docs/installation/helm/), which the
  PostgreSQL provider needs.
- The **DuckDB Analytics** solution from the Plugin Hub. In the install plan,
  pick **PostgreSQL (CNPG)** as the catalog. The solution installs it with the
  DuckLake provider and the DuckDB and User Management plugins.
- A PostgreSQL Instance for the lake's catalog, and an S3 bucket added as a
  `BackupStorage` in the same namespace.

DuckLake keeps table data as Parquet files in your bucket and the table
metadata in PostgreSQL. DuckDB provides the query compute on top.

## Create the lake

Open **DuckDB** in the sidebar, name the lake, and pick the PostgreSQL Instance
and the storage.

![Creating a DuckLake: name, namespace, PostgreSQL catalog, backup storage](images/create-lake.png)

The lake was Ready in about 20 seconds. DuckDB access is per user, so the next
screen sends you to the lake's **Access** tab. Create an API key named after your
OpenEverest username with the `readWrite` role. Then, in the DuckDB Explorer,
click **Create write endpoint**. Ours was Ready in about 15 seconds.

## Load the trips

The data is April 2019 from the NYC taxi dataset, as published for DuckDB:
`https://blobs.duckdb.org/data/taxi_2019_04.parquet`.

The file is 127 MB and browser upload stops at 100 MiB. Re-compressing it with
the DuckDB CLI brought it to 98 MB with every row intact:

```bash
duckdb -c "COPY (FROM 'taxi_2019_04.parquet')
  TO 'taxi_april_2019.parquet' (COMPRESSION zstd, COMPRESSION_LEVEL 19)"
```

Click **Upload file**, choose the file, and name the table `trips`.

![Uploading the Parquet file into a new table](images/upload-file.png)

7,433,139 rows were queryable in about half a minute. For bigger files, import
them from object storage instead.

## Import the zones from PostgreSQL

Trips refer to pickup zones by number. The names are in the
[zone lookup table](https://datasets-documentation.s3.eu-west-3.amazonaws.com/nyc-taxi/taxi_zone_lookup.csv),
which we had loaded into PostgreSQL as `taxi_zones`.

Click **Import data**, pick the PostgreSQL Instance, and pick the table. There
is no connection string to copy.

![Importing the taxi_zones table from a PostgreSQL Instance](images/import-postgres.png)

## Join

```sql
SELECT z.borough, z.zone, count(*) AS trips,
       round(avg(t.total_amount), 2) AS avg_total
FROM lake.trips t
JOIN lake.taxi_zones z ON t.pickup_location_id = z.locationid
GROUP BY ALL
ORDER BY trips DESC
LIMIT 10;
```

![The ten busiest pickup zones in the DuckDB Explorer](images/join.png)

It took about 9 seconds the first time and about 4 after that. The Upper East Side South had the
most pickups, 328,973. JFK Airport is the outlier on price: an average of 57.24
dollars, against 15 to 19 in the busy Manhattan zones.

## Clean the data

Real data is messy. This file has trips dated 2008 and 2033, and negative
totals:

```sql
DELETE FROM lake.trips
WHERE pickup_at < '2019-04-01' OR pickup_at >= '2019-05-01'
   OR total_amount < 0;
```

That removed 12,216 rows. The delete does not destroy history: **Snapshot
history** lists every change to the lake, and you can query the table as it was
before.

```sql
SELECT count(*) FROM lake.trips AT (VERSION => 2);
```

![Querying the table as of an earlier snapshot](images/time-travel.png)

The old snapshot still has all 7,433,139 rows. Today's table has 7,420,923.

## Keep a summary up to date

Build the summary in the SQL editor and click **Run**:

```sql
CREATE OR REPLACE TABLE lake.daily_summary AS
SELECT CAST(pickup_at AS DATE) AS day, count(*) AS trips,
       round(sum(total_amount), 2) AS revenue
FROM lake.trips
GROUP BY ALL
ORDER BY day;
```

Then click **Schedule**, name the job, and give it a cron expression. Ours runs
every hour. `CREATE OR REPLACE` rebuilds the table on each run, so running it
twice does no harm.

![Scheduling the SQL from the editor: job name and cron expression](images/schedule.png)

You do not have to wait for the next hour: **Run now** starts it immediately.
Our first run showed Succeeded about 20 seconds later, with one row for each of
the 30 days. The job sits next to the import, where you can pause or delete it,
and a failed run shows its error there.

![The scheduled job next to the PostgreSQL import, and the first summary rows](images/jobs.png)

## What it does not do yet

- **Production use.** The DuckLake provider and the DuckDB and User Management
  plugins are alpha.
- **A scheduled job** runs one SQL statement. There are no multi-step pipelines.
- **Connecting from your laptop** is off by default. An administrator has to
  enable the client API ingress with a host name and TLS.
- **Browser upload** is limited to 100 MiB.
- **Charts** are drawn only from the rows a query returned. They are for a quick
  look, not for dashboards.

If you have a few million rows and a PostgreSQL database next to them, try it,
and tell us which of these limits gets in your way first.
