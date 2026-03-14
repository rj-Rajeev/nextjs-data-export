"use client"

import { useEffect, useState } from "react"

export default function Home() {

  const [orders, setOrders] = useState([])
  const [page, setPage] = useState(1)
  const [status, setStatus] = useState("")
  const [exportJob, setExportJob] = useState(null)

  async function loadOrders() {
    const res = await fetch(`/api/orders?page=${page}&status=${status}`)
    const data = await res.json()
    setOrders(data)
  }

  useEffect(() => {
    loadOrders()
  }, [page, status])

  async function startExport() {
    if (exportJob?.status === "processing") return;


    try {
      const res = await fetch("/api/export", {
        method: "POST",
        body: JSON.stringify({ filters: { status } }),
      });

      const data = await res.json();

      setExportJob({
        id: data.jobId,
        status: "processing",
        progress: 0,
      });
    } catch (err) {
      console.error(err);
    }
  }

  async function fetchExportStatus() {

    const res = await fetch("/api/export/status")
    const job = await res.json()

    if (job) setExportJob(job);
  }

  useEffect(() => {

    fetchExportStatus()

    const timer = setInterval(fetchExportStatus, 3000)

    return () => clearInterval(timer)

  }, [])


  return (

    <div className="min-h-screen bg-gray-100 p-10">

      <div className="max-w-6xl mx-auto bg-white shadow rounded-lg p-6">

        <h1 className="text-2xl font-bold mb-6">Orders</h1>

        <div className="flex items-center gap-4 mb-6">

          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="border p-2 rounded"
          >
            <option value="">All</option>
            <option value="active">Active</option>
            <option value="completed">Completed</option>
          </select>

          <button
            onClick={startExport}
            disabled={exportJob?.status === "processing"}
            className="bg-blue-600 text-white px-4 py-2 rounded disabled:opacity-50"
          >
            {exportJob?.status === "processing"
              ? "Exporting..."
              : "Export CSV"}
          </button>

        </div>

        {exportJob && (

          <div className="mb-6 p-3 bg-gray-50 border rounded">

            <p>Status: <b>{exportJob.status}</b></p>

            {exportJob.status === "processing" &&
              <p>Progress: {exportJob.progress} rows</p>
            }

            {exportJob.status === "completed" &&
              <a
                href={`/api/export/${exportJob.id}/download`}
                className="text-blue-600 underline"
              >
                Download CSV
              </a>
            }

            {exportJob.createdAt &&
              <p className="text-sm text-gray-500">
                Last export: {new Date(exportJob.createdAt).toLocaleString()}
              </p>
            }

          </div>

        )}

        <div className="overflow-x-auto">

          <table className="w-full border">

            <thead className="bg-gray-200">
              <tr>
                <th className="p-2 text-left">ID</th>
                <th className="p-2 text-left">Customer</th>
                <th className="p-2 text-left">Status</th>
                <th className="p-2 text-left">Amount</th>
              </tr>
            </thead>

            <tbody>

              {orders.map((o) => (

                <tr key={o.id} className="border-t hover:bg-gray-50">
                  <td className="p-2">{o.id}</td>
                  <td className="p-2">{o.customer}</td>
                  <td className="p-2">{o.status}</td>
                  <td className="p-2">${o.amount}</td>
                </tr>

              ))}

            </tbody>

          </table>

        </div>

        <div className="flex justify-between mt-6">

          <button
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="px-4 py-2 border rounded hover:bg-gray-100"
          >
            Previous
          </button>

          <span>Page {page}</span>

          <button
            onClick={() => setPage((p) => p + 1)}
            className="px-4 py-2 border rounded hover:bg-gray-100"
          >
            Next
          </button>

        </div>

      </div>

    </div>

  )
}