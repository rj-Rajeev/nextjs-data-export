import db from "@/lib/db"
import { NextResponse } from "next/server"

export async function GET() {

  const job = db.prepare(`
    SELECT id, status, progress, filePath, createdAt
    FROM export_jobs
    ORDER BY id DESC
    LIMIT 1
  `).get()

  return NextResponse.json(job || null)
}