import fs from "fs"
import db from "../lib/db.js"

if (fs.existsSync("dev.db")) {
  fs.unlinkSync("dev.db")
  console.log("Old database removed")
}

db.exec(`
CREATE TABLE IF NOT EXISTS orders (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  customer TEXT,
  status TEXT,
  amount REAL,
  createdAt TEXT
);

CREATE TABLE IF NOT EXISTS export_jobs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  status TEXT NOT NULL,
  filters TEXT,
  progress INTEGER DEFAULT 0,
  lastProcessedId INTEGER DEFAULT 0,
  retryCount INTEGER DEFAULT 0,
  filePath TEXT,
  error TEXT,
  createdAt TEXT DEFAULT CURRENT_TIMESTAMP,
  updatedAt TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_orders_status_id
ON orders(status, id);
`)

const insert = db.prepare(`
INSERT INTO orders (customer, status, amount, createdAt)
VALUES (?, ?, ?, ?)
`)

for (let i = 1; i <= 5000; i++) {
  insert.run(
    `Customer ${i}`,
    i % 2 === 0 ? "active" : "completed",
    Math.floor(Math.random() * 1000),
    new Date().toISOString()
  )
}

console.log("Database initialized with 5000 orders")