import db from "../lib/db.js";
import { createObjectCsvWriter } from "csv-writer";
import fs from "fs";

const BATCH_SIZE = 1000;
const MAX_RETRIES = 3;

function claimJob() {
  const job = db
    .prepare(
      `
    UPDATE export_jobs
    SET status = 'processing',
        updatedAt = datetime('now')
    WHERE id = (
      SELECT id
      FROM export_jobs
      WHERE
        status = 'pending'
        OR (status = 'failed' AND retryCount < ?)
        OR (status = 'processing' AND updatedAt < datetime('now','-5 minutes'))
      ORDER BY createdAt
      LIMIT 1
    )
    RETURNING *
  `,
    )
    .get(MAX_RETRIES);

  return job;
}

function cleanupOldExports(currentFile) {

  const files = fs.readdirSync("exports");

  for (const file of files) {

    const filePath = `exports/${file}`

    if (filePath !== currentFile) {
      fs.unlinkSync(filePath)
    }

  }

}

async function processJob(job) {
  const filters = JSON.parse(job.filters || "{}");

  const filePath = `exports/export-${job.id}.csv`;

  if (!fs.existsSync("exports")) {
    fs.mkdirSync("exports");
  }

  const csvWriter = createObjectCsvWriter({
    path: filePath,
    header: [
      { id: "id", title: "ID" },
      { id: "customer", title: "Customer" },
      { id: "status", title: "Status" },
      { id: "amount", title: "Amount" },
      { id: "createdAt", title: "Created At" },
    ],
    append: fs.existsSync(filePath),
  });

  let lastId = job.lastProcessedId || 0;

  while (true) {
    let query = `
      SELECT id, customer, status, amount, createdAt
      FROM orders
      WHERE id > ?
    `;

    const params = [lastId];

    if (filters.status) {
      query += ` AND status = ?`;
      params.push(filters.status);
    }

    query += ` ORDER BY id LIMIT ?`;
    params.push(BATCH_SIZE);

    const rows = db.prepare(query).all(...params);

    if (rows.length === 0) break;

    await csvWriter.writeRecords(rows);

    lastId = rows[rows.length - 1].id;

    db.prepare(
      `
      UPDATE export_jobs
      SET lastProcessedId = ?,
          progress = progress + ?,
          updatedAt = datetime('now')
      WHERE id = ?
    `,
    ).run(lastId, rows.length, job.id);
  }

  db.prepare(
    `
    UPDATE export_jobs
    SET status = 'completed',
        filePath = ?,
        updatedAt = datetime('now')
    WHERE id = ?
  `,
  ).run(filePath, job.id);

  cleanupOldExports(filePath);

  console.log(`Export completed for job ${job.id}`);
}


async function runWorker() {
  const job = claimJob();

  if (!job) return;

  try {
    await processJob(job);
  } catch (err) {
    db.prepare(
      `
      UPDATE export_jobs
      SET status = 'failed',
          retryCount = retryCount + 1,
          updatedAt = datetime('now'),
          error = ?
      WHERE id = ?
    `,
    ).run(err.message, job.id);

    console.error("Export failed:", err);
  }
}

setInterval(runWorker, 5000);
