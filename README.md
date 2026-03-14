
# Running the Project

### Install dependencies

```
npm install
```

---

### 1️⃣ Initialize the database (optional)

```
node scripts/init-db.js
```

This script deletes the existing dev.db (if present), recreates the database schema, and inserts sample data.

You only need to run this command if you want to reset or regenerate the database with fresh sample data.

---

### 2️⃣ Start the application

Terminal 1:

```
npm run dev
```

#### 3️⃣ Start worker

Terminal 2:

```
node workers/exportWorker.js
```
---

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

# Large Dataset Export System (Next.js)

## Overview

This project demonstrates a scalable approach to exporting a **large dataset (up to millions of rows)** from a database into a CSV file while ensuring:

* The database remains responsive for normal transactional operations
* Export operations run in the background
* Failed exports can **resume from the last processed record**
* Memory usage remains constant regardless of dataset size

The implementation uses **Next.js API routes**, a **background worker**, and **batch processing** to handle large exports safely.

---

# Architecture

```
Frontend (Next.js UI)
        │
        ▼
Next.js API Server
        │
        ▼
Database (SQLite for demo)
        │
        ▼
Export Job Queue (export_jobs table)
        │
        ▼
Background Worker
        │
        ▼
CSV File Generation
        │
        ▼
Download API (streaming)
```

---

# Key Design Goals

### 1. Avoid Database Overload

Export queries run in **small batches (1000 rows)** instead of loading all rows at once.

### 2. Non-Blocking Exports

Exports run in a **background worker**, so the API server remains responsive.

### 3. Resumable Exports

If a worker crashes, export resumes from the **last processed ID**.

### 4. Minimal Infrastructure

Instead of external queue systems like **BullMQ or RabbitMQ**, this project uses a **database table as a lightweight job queue**.

This reduces setup complexity and keeps the project runnable locally in a few steps.

---

# Technology Stack

* **Next.js (App Router)**
* **Node.js**
* **SQLite (better-sqlite3)**
* **CSV Writer**
* **Tailwind CSS**

---

# Project Structure

```
app/
 ├── api/
 │    ├── orders/
 │    ├── export/
 │    │     ├── route.js
 │    │     ├── status/
 │    │     └── [id]/download/
 │
workers/
 └── exportWorker.js

scripts/
 └── init-db.js

lib/
 └── db.js
```

---

# Database Schema

### orders

```
id
customer
status
amount
createdAt
```

### export_jobs

```
id
status
filters
progress
lastProcessedId
retryCount
filePath
error
createdAt
updatedAt
```

This table also acts as a **job queue**.

---

# How Export Works

### Step 1 — User clicks Export

The UI sends:

```
POST /api/export
```

The API creates a new record in `export_jobs`.

---

### Step 2 — Worker Picks Job

The worker runs every few seconds:

```
SELECT job FROM export_jobs
WHERE status='pending'
```

The job is marked:

```
status = 'processing'
```

---

### Step 3 — Batch Processing

Rows are fetched in batches:

```
SELECT *
FROM orders
WHERE id > lastProcessedId
ORDER BY id
LIMIT 1000
```

Advantages:

* avoids OFFSET scanning
* keeps queries fast
* prevents database overload

---

### Step 4 — CSV Generation

Each batch is appended to the CSV file.

```
DB → Batch Query → CSV Write → Update Progress
```

---

### Step 5 — Resume After Failure

Each batch updates:

```
lastProcessedId
progress
updatedAt
```

If the worker crashes:

```
export resumes from lastProcessedId
```

Example:

```
Rows processed: 3000
Worker crash
Restart worker
Continue from row 3001
```

---

### Step 6 — File Download

Once complete:

```
GET /api/export/{id}/download
```

The CSV is **streamed** to the browser to avoid loading the full file into memory.

---

# Query Optimization

Instead of OFFSET pagination:

```
LIMIT 1000 OFFSET 500000
```

This system uses **cursor pagination**:

```
WHERE id > lastProcessedId
LIMIT 1000
```

Benefits:

* avoids scanning large parts of the table
* keeps queries fast even with millions of rows

---

# Error Handling

If an export fails:

```
status = failed
retryCount += 1
```

The worker retries jobs up to a maximum retry limit.

If a worker crashes mid-export:

```
processing jobs older than X minutes
are automatically retried
```

---

# Why Not BullMQ / Redis?

For simplicity and minimal infrastructure, this project uses the database as a queue.

Advantages:

* no external services required
* easier to run locally
* fewer dependencies

For production systems with high throughput, a distributed queue like **Redis + BullMQ** could be used.

---

# Handling Very Large Exports

The system avoids memory issues by:

* processing rows in **fixed-size batches**
* writing CSV **incrementally**
* streaming downloads

Memory usage remains constant regardless of dataset size.

---

# Possible Production Improvements

In a real production system:

### Object Storage

Instead of storing files locally:

```
Worker → Upload CSV → AWS S3
```

Users receive a **signed download URL**.

---

### Distributed Workers

Multiple workers can process jobs concurrently.

---

### Event-Driven Queue

Use:

* Redis
* Kafka
* RabbitMQ

for high-throughput job processing.

---

# UI Features

The frontend provides:

* paginated dataset view
* filter controls
* export button
* export progress tracking
* CSV download link

---

# Summary

This solution demonstrates a scalable export system that:

* handles **millions of rows**
* prevents database overload
* supports **resumable exports**
* runs **background workers**
* requires **minimal infrastructure**

The design balances **simplicity, performance, and reliability**.

---
