import { useState, useEffect } from 'react'
import type { PreviewResult } from '../../types'

interface Props {
  preview: PreviewResult
  onAnalyze: (config: {
    playerCol: string
    filterCol: string
    filterValues: string[]
    selectedCols: string[]
    saveBaseline: boolean
    useAI: boolean
  }) => void
  loading: boolean
}

export default function ConfigPanel({ preview, onAnalyze, loading }: Props) {
  const [playerCol, setPlayerCol] = useState(preview.detected_player_col || '')
  const [filterCol, setFilterCol] = useState('')
  const [filterValues, setFilterValues] = useState<string[]>([])
  const [selectedCols, setSelectedCols] = useState<string[]>(preview.columns.numeric.slice(0, 8))
  const [saveBaseline, setSaveBaseline] = useState(false)
  const [useAI, setUseAI] = useState(false)

  useEffect(() => { setSelectedCols(preview.columns.numeric.slice(0, 8)) }, [preview])

  const toggleCol = (col: string) =>
    setSelectedCols(c => c.includes(col) ? c.filter(x => x !== col) : [...c, col])

  const submit = () => {
    if (selectedCols.length === 0) return
    onAnalyze({ playerCol, filterCol, filterValues, selectedCols, saveBaseline, useAI })
  }

  return (
    <div className="bg-white rounded-xl shadow-sm p-6 mb-6">
      <div className="grid grid-cols-2 gap-6 mb-5">
        <div>
          <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">Player / Athlete Column</label>
          <select value={playerCol} onChange={e => setPlayerCol(e.target.value)}
            className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1A5276]">
            <option value="">— None —</option>
            {preview.columns.all.map(c => <option key={c}>{c}</option>)}
          </select>
        </div>
        <div>
          <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">Filter Rows By (optional)</label>
          <select value={filterCol} onChange={e => { setFilterCol(e.target.value); setFilterValues([]) }}
            className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1A5276]">
            <option value="">— None —</option>
            {preview.columns.group.map(c => <option key={c}>{c}</option>)}
          </select>
        </div>
      </div>

      <div className="mb-5">
        <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Metrics to Analyze</label>
        <div className="flex flex-wrap gap-2">
          {preview.columns.numeric.map(col => (
            <button key={col} onClick={() => toggleCol(col)}
              className={`px-3 py-1 rounded-full text-xs font-medium transition-colors border ${selectedCols.includes(col) ? 'bg-[#1A5276] text-white border-[#1A5276]' : 'bg-white text-gray-500 border-gray-200 hover:border-[#1A5276]'}`}>
              {col}
            </button>
          ))}
        </div>
        {selectedCols.length === 0 && <p className="text-xs text-red-500 mt-2">Select at least one metric.</p>}
      </div>

      <div className="flex items-center gap-6 mb-5">
        <label className="flex items-center gap-2 text-sm text-gray-600 cursor-pointer">
          <input type="checkbox" checked={saveBaseline} onChange={e => setSaveBaseline(e.target.checked)} className="rounded" />
          Save as baseline session
        </label>
        <label className="flex items-center gap-2 text-sm text-gray-600 cursor-pointer">
          <input type="checkbox" checked={useAI} onChange={e => setUseAI(e.target.checked)} className="rounded" />
          Use AI summary (Claude)
        </label>
      </div>

      <button onClick={submit} disabled={loading || selectedCols.length === 0}
        className="bg-[#1A5276] hover:bg-[#154360] text-white font-semibold px-8 py-2.5 rounded-lg transition-colors disabled:opacity-50">
        {loading ? 'Analyzing…' : 'Run Analysis →'}
      </button>
    </div>
  )
}
