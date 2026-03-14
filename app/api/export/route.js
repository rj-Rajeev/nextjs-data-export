import db from "@/lib/db"
import { NextResponse } from "next/server"

export async function POST(req) {

  try {

    const body = await req.json().catch(() => ({}))
    const filters = body.filters || {}

    const stmt = db.prepare(`
      INSERT INTO export_jobs
      (status, filters, progress, lastProcessedId, createdAt)
      VALUES (?, ?, ?, ?, ?)
    `)

    const result = stmt.run(
      "pending",
      JSON.stringify(filters),
      0,
      0,
      new Date().toISOString()
    )

    return NextResponse.json({
      jobId: result.lastInsertRowid
    })

  } catch (error) {

    console.error(error)

    return NextResponse.json(
      { error: "Failed to create export job" },
      { status: 500 }
    )

  }

}