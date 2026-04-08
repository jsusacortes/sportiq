import type { AnalysisStats } from '../../types'

export default function MetricCards({ stats, metrics }: { stats: AnalysisStats; metrics: string[] }) {
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
      {metrics.slice(0, 4).map(m => {
        const s = stats.overall[m]
        if (!s) return null
        return (
          <div key={m} className="bg-white rounded-xl p-5 border-t-4 border-[#1A5276] shadow-sm text-center">
            <div className="text-[10px] font-semibold text-gray-400 uppercase tracking-widest mb-1">{m}</div>
            <div className="text-3xl font-bold text-[#1A5276]">{s.mean}</div>
            <div className="text-[11px] text-gray-400 mt-1">avg · max {s.max}</div>
          </div>
        )
      })}
    </div>
  )
}
