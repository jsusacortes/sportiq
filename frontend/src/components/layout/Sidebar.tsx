import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { useTeam } from '../../context/TeamContext'
import { updateTeam } from '../../api/teams'
import { getReports } from '../../api/reports'
import type { Report } from '../../types'

const SPORTS = ['Lacrosse','Soccer','Basketball','Football','Hockey','Baseball','Softball','Rugby','Volleyball','Swimming','Track & Field','Tennis','Other']
const LEVELS = ['High School','College','Semi-Pro','Professional','Amateur','Club','Other']
const COUNTRIES = ['United States','Canada','United Kingdom','Australia','Germany','France','Spain','Brazil','Japan','Other']

export default function Sidebar() {
  const { user, logout } = useAuth()
  const { team, refreshTeam, reportsRefreshKey } = useTeam()
  const navigate = useNavigate()
  const [editing, setEditing] = useState(false)
  const [reports, setReports] = useState<Report[]>([])
  const [editForm, setEditForm] = useState({ name: '', sport: '', level: '', country: '', num_athletes: 0, phone: '' })
  const [saving, setSaving] = useState(false)
  const [expandedReport, setExpandedReport] = useState<number | null>(null)

  useEffect(() => {
    getReports().then(r => setReports(r.data.slice(0, 5))).catch(() => {})
  }, [reportsRefreshKey])

  const openEdit = () => {
    if (team) setEditForm({ name: team.name, sport: team.sport, level: team.level, country: team.country, num_athletes: team.num_athletes, phone: team.phone || '' })
    setEditing(true)
  }

  const saveEdit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    try {
      await updateTeam(editForm)
      await refreshTeam()
      setEditing(false)
    } finally {
      setSaving(false)
    }
  }

  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setEditForm(f => ({ ...f, [k]: k === 'num_athletes' ? Number(e.target.value) : e.target.value }))

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  return (
    <>
      <aside className="w-60 min-h-screen bg-[#1A5276] text-white flex flex-col flex-shrink-0">
        {/* Branding */}
        <div className="px-5 pt-6 pb-4">
          <div className="text-xl font-extrabold tracking-tight">⚡ SportIQ</div>
          <div className="text-[10px] text-white/50 uppercase tracking-widest mt-0.5">Performance Analytics</div>
        </div>

        <div className="mx-4 border-t border-white/10" />

        {/* Team info */}
        <div className="px-5 py-4">
          <div className="font-bold text-sm">{team?.name || '—'}</div>
          <div className="text-[11px] text-white/60 mt-0.5">{team?.sport} · {team?.level}</div>
          <div className="text-[11px] text-white/50">{team?.country} · {team?.num_athletes} athletes</div>
          <button onClick={openEdit}
            className="mt-3 text-[11px] bg-white/10 hover:bg-white/20 text-white px-3 py-1 rounded-full transition-colors">
            Edit Profile
          </button>
        </div>

        <div className="mx-4 border-t border-white/10" />

        {/* Recent Reports */}
        <div className="px-5 py-4 flex-1 overflow-y-auto">
          <div className="text-[10px] text-white/40 uppercase tracking-widest font-semibold mb-3">Recent Reports</div>
          {reports.length === 0 ? (
            <div className="text-[11px] text-white/30">No reports yet.</div>
          ) : (
            <div className="space-y-1">
              {reports.map(r => (
                <div key={r.id}>
                  <button
                    onClick={() => setExpandedReport(expandedReport === r.id ? null : r.id)}
                    className="w-full text-left text-[11px] text-white/70 hover:text-white py-1.5 flex items-start gap-2 transition-colors"
                  >
                    <span className="mt-0.5 text-white/30">▸</span>
                    <span className="leading-tight">{r.title.length > 30 ? r.title.slice(0, 30) + '…' : r.title}</span>
                  </button>
                  {expandedReport === r.id && (
                    <div className="ml-4 mb-2 text-[10px] text-white/50 leading-relaxed bg-white/5 rounded p-2">
                      <div className="text-white/30 mb-1">{r.created_at?.slice(0, 10)}</div>
                      {r.summary.slice(0, 200)}{r.summary.length > 200 ? '…' : ''}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="mx-4 border-t border-white/10" />

        {/* Account */}
        <div className="px-5 py-4">
          <div className="text-[11px] text-white/40 mb-0.5">{user?.full_name}</div>
          <div className="text-[10px] text-white/30 mb-3">{user?.email}</div>
          <button onClick={handleLogout}
            className="w-full text-[11px] border border-white/20 hover:bg-white/10 text-white/70 hover:text-white py-1.5 rounded-lg transition-colors">
            Log Out
          </button>
        </div>
      </aside>

      {/* Edit drawer overlay */}
      {editing && (
        <div className="fixed inset-0 z-50 flex">
          <div className="flex-1 bg-black/40" onClick={() => setEditing(false)} />
          <div className="w-80 bg-white h-full shadow-2xl overflow-y-auto">
            <div className="p-6">
              <div className="flex items-center justify-between mb-6">
                <h2 className="font-bold text-[#1A5276] text-lg">Edit Team Profile</h2>
                <button onClick={() => setEditing(false)} className="text-gray-400 hover:text-gray-600 text-xl">✕</button>
              </div>
              <form onSubmit={saveEdit} className="space-y-4">
                {[
                  { label: 'Team Name', key: 'name', type: 'text' },
                  { label: 'Phone', key: 'phone', type: 'text' },
                ].map(f => (
                  <div key={f.key}>
                    <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">{f.label}</label>
                    <input type={f.type} value={(editForm as any)[f.key]} onChange={set(f.key)}
                      className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1A5276]" />
                  </div>
                ))}
                {[
                  { label: 'Sport', key: 'sport', opts: SPORTS },
                  { label: 'Level', key: 'level', opts: LEVELS },
                  { label: 'Country', key: 'country', opts: COUNTRIES },
                ].map(f => (
                  <div key={f.key}>
                    <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">{f.label}</label>
                    <select value={(editForm as any)[f.key]} onChange={set(f.key)}
                      className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1A5276]">
                      {f.opts.map(o => <option key={o}>{o}</option>)}
                    </select>
                  </div>
                ))}
                <div>
                  <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">Athletes</label>
                  <input type="number" min={1} max={200} value={editForm.num_athletes} onChange={set('num_athletes')}
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1A5276]" />
                </div>
                <button type="submit" disabled={saving}
                  className="w-full bg-[#1A5276] hover:bg-[#154360] text-white font-semibold py-2 rounded-lg transition-colors disabled:opacity-60">
                  {saving ? 'Saving…' : 'Save Changes'}
                </button>
              </form>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
