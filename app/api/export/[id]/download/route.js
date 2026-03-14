import db from "@/lib/db"
import fs from "fs"

export async function GET(req, { params }) {

  const { id } = await params

  const job = db.prepare(`
    SELECT filePath
    FROM export_jobs
    WHERE id = ?
  `).get(id)

  if (!job || !fs.existsSync(job.filePath)) {
    return new Response("File not ready", { status: 404 })
  }

  const stream = fs.createReadStream(job.filePath)

  return new Response(stream, {
    headers: {
      "Content-Type": "text/csv",
      "Content-Disposition": `attachment; filename="export-${id}.csv"`
    }
  })
}