---
title: "7.4 Million Taxi Trips in DuckDB on Kubernetes"
date: 2026-12-22T12:00:00+03:00
# Publish only after all of these are released, then repeat the steps on the release:
# - hub#205 (user management in the DuckDB Analytics solution)
# - plugin-hub#52 (Hub installs apply a plugin's default values)
# - an OpenEverest release whose bundled Extension Hub has solutions
# - plugin-duckdb#90 and #91 (column order, bar chart), plugin-user-management#55
draft: true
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
New York yellow taxi trips. This is what it looked like, including what did not
work from the UI.

## What you need

- A Kubernetes cluster with OpenEverest. We used three 4 vCPU, 8 GB nodes on
  Linode Kubernetes Engine.
- The **DuckDB Analytics** solution from the Extension Hub. It installs the
  PostgreSQL and DuckLake providers and the DuckDB and User Management plugins.
- A PostgreSQL Instance for the lake's catalog, and an S3 bucket added as a
  `BackupStorage` in the same namespace.

DuckLake keeps table data as Parquet files in your bucket and the table
metadata in PostgreSQL. DuckDB provides the query compute on top.

## Create the lake

Open **DuckDB** in the sidebar, name the lake, and pick the PostgreSQL Instance
and the storage.

![Creating a DuckLake: name, namespace, PostgreSQL catalog, backup storage](images/create-lake.png)

The lake was Ready in about 25 seconds. DuckDB access is per user, so the next
screen sends you to the lake's **Access** tab to add one named after your
OpenEverest username. In the DuckDB Explorer, click **Create write endpoint**.
Ours was Ready in about 10 seconds.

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

7,433,139 rows were queryable about 15 seconds later. For bigger files, import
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

The first run returned in about 7 seconds. The Upper East Side South had the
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

Create the table in the SQL editor:

```sql
CREATE TABLE lake.daily_summary (day DATE, trips BIGINT, revenue DOUBLE);
```

The UI can schedule imports, but not a query you wrote yourself. For that, apply
a `DuckDBJob`. `MERGE` makes it safe to run again and again:

```yaml
apiVersion: duckdb.openeverest.io/v1alpha1
kind: DuckDBJob
metadata:
  name: daily-summary
  namespace: analytics
spec:
  endpointRef:
    name: taxi-duckdb-writer
  schedule: "0 * * * *"
  idempotencyKey: daily-summary
  sql: |
    MERGE INTO lake.daily_summary AS s
    USING (
      SELECT CAST(pickup_at AS DATE) AS day, count(*) AS trips,
             round(sum(total_amount), 2) AS revenue
      FROM lake.trips
      GROUP BY ALL
    ) AS n
    ON s.day = n.day
    WHEN MATCHED THEN UPDATE SET trips = n.trips, revenue = n.revenue
    WHEN NOT MATCHED THEN INSERT VALUES (n.day, n.trips, n.revenue)
```

The job then shows up in the Explorer next to the import, where you can pause or
delete it. We ran it every two minutes while testing; each run took under 10
seconds.

![The scheduled SQL job and the PostgreSQL import in the Explorer](images/jobs.png)

## What it does not do yet

- **Scheduling your own SQL** needs the YAML above.
- **Connecting from your laptop** is off by default. An administrator has to
  enable the client API ingress with a host name and TLS.
- **Browser upload** is limited to 100 MiB.
- **Charts** are drawn only from the rows a query returned. They are for a quick
  look, not for dashboards.

If you have a few million rows and a PostgreSQL database next to them, try it,
and tell us which of these limits gets in your way first.
