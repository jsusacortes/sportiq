import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { createTeam } from '../api/teams'
import { useTeam } from '../context/TeamContext'
import { useAuth } from '../context/AuthContext'

const SPORTS = ['Lacrosse','Soccer','Basketball','Football','Hockey','Baseball','Softball','Rugby','Volleyball','Swimming','Track & Field','Tennis','Other']
const LEVELS = ['High School','College','Semi-Pro','Professional','Amateur','Club','Other']
const COUNTRIES = ['United States','Canada','United Kingdom','Australia','Germany','France','Spain','Brazil','Japan','Other']

export default function OnboardingPage() {
  const { user } = useAuth()
  const { setTeam } = useTeam()
  const navigate = useNavigate()
  const [form, setForm] = useState({ name: '', sport: 'Lacrosse', level: 'High School', country: 'United States', num_athletes: 20, phone: '' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm(f => ({ ...f, [k]: k === 'num_athletes' ? Number(e.target.value) : e.target.value }))

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    if (!form.name.trim()) { setError('Team name is required.'); return }
    setLoading(true)
    try {
      const res = await createTeam(form)
      setTeam(res.data)
      navigate('/dashboard')
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to create team.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#F0F2F5] flex items-center justify-center px-4">
      <div className="bg-white rounded-2xl shadow-lg p-10 w-full max-w-lg">
        <div className="text-center mb-4">
          <div className="text-3xl font-extrabold text-[#1A5276] tracking-tight">⚡ SportIQ</div>
          <div className="text-sm text-gray-500 mt-1">Welcome, {user?.full_name}! Set up your team — Step 2 of 2</div>
        </div>

        <div className="flex items-center gap-2 mb-7">
          <div className="flex items-center gap-1.5 text-xs text-[#148F77] font-semibold">
            <span className="w-5 h-5 rounded-full bg-[#148F77] text-white flex items-center justify-center text-[10px]">✓</span>
            Account
          </div>
          <div className="flex-1 h-0.5 bg-gray-200" />
          <div className="flex items-center gap-1.5 text-xs text-[#1A5276] font-semibold">
            <span className="w-5 h-5 rounded-full bg-[#1A5276] text-white flex items-center justify-center text-[10px]">2</span>
            Team Profile
          </div>
        </div>

        <form onSubmit={submit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">Team / Organization Name *</label>
            <input value={form.name} onChange={set('name')} placeholder="e.g. Westview Lacrosse"
              className="w-full border border-gray-200 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#1A5276]" />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">Sport</label>
              <select value={form.sport} onChange={set('sport')}
                className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#1A5276]">
                {SPORTS.map(s => <option key={s}>{s}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">Level</label>
              <select value={form.level} onChange={set('level')}
                className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#1A5276]">
                {LEVELS.map(l => <option key={l}>{l}</option>)}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">Country</label>
              <select value={form.country} onChange={set('country')}
                className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#1A5276]">
                {COUNTRIES.map(c => <option key={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">Athletes</label>
              <input type="number" min={1} max={200} value={form.num_athletes} onChange={set('num_athletes')}
                className="w-full border border-gray-200 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#1A5276]" />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">Phone (optional)</label>
            <input value={form.phone} onChange={set('phone')} placeholder="+1 555 000 0000"
              className="w-full border border-gray-200 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#1A5276]" />
          </div>

          {error && <p className="text-sm text-red-600">{error}</p>}

          <button type="submit" disabled={loading}
            className="w-full bg-[#1A5276] hover:bg-[#154360] text-white font-semibold py-2.5 rounded-lg transition-colors disabled:opacity-60">
            {loading ? 'Setting up…' : 'Complete Setup →'}
          </button>
        </form>
      </div>
    </div>
  )
}
