import { useEffect, useState } from 'react'
import { getHistory } from '../../api/uploads'
import type { UploadRecord } from '../../types'

export default function UploadHistoryTable() {
  const [records, setRecords] = useState<UploadRecord[]>([])
  const [open, setOpen] = useState(false)

  useEffect(() => {
    if (open) getHistory().then(r => setRecords(r.data)).catch(() => {})
  }, [open])

  return (
    <div className="bg-white rounded-xl shadow-sm overflow-hidden">
      <button onClick={() => setOpen(o => !o)}
        className="w-full flex items-center justify-between px-6 py-4 text-sm font-semibold text-gray-600 hover:bg-gray-50 transition-colors">
        <span>Upload History</span>
        <span className="text-gray-300">{open ? '▲' : '▼'}</span>
      </button>
      {open && (
        <div className="px-6 pb-5">
          {records.length === 0
            ? <p className="text-sm text-gray-400">No uploads yet.</p>
            : <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-xs text-gray-400 uppercase tracking-wide border-b border-gray-100">
                    <th className="pb-2">File</th>
                    <th className="pb-2">Activity</th>
                    <th className="pb-2">Date</th>
                  </tr>
                </thead>
                <tbody>
                  {records.map(r => (
                    <tr key={r.id} className="border-b border-gray-50 last:border-0">
                      <td className="py-2 text-gray-700">{r.filename}</td>
                      <td className="py-2 text-gray-500">{r.activity_type}</td>
                      <td className="py-2 text-gray-400 text-xs">{r.uploaded_at?.slice(0, 10)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
          }
        </div>
      )}
    </div>
  )
}
