import db from "@/lib/db"
import { NextResponse } from "next/server"

export async function GET(req) {

  const { searchParams } = new URL(req.url)

  const page = parseInt(searchParams.get("page") || "1")
  const pageSize = 1000
  const offset = (page - 1) * pageSize

  const status = searchParams.get("status")

  let query = `
    SELECT * FROM orders
  `

  let params = []

  if (status) {
    query += ` WHERE status = ?`
    params.push(status)
  }

  query += ` ORDER BY id LIMIT ? OFFSET ?`
  params.push(pageSize, offset)

  const rows = db.prepare(query).all(...params)

  return NextResponse.json(rows)

}