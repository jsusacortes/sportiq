import type { Spike } from '../../types'

export default function SpikeAlerts({ spikes }: { spikes: Spike[] }) {
  if (!spikes || spikes.length === 0) return null
  return (
    <div className="mb-6">
      <div className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Load Spike Alerts</div>
      <div className="space-y-2">
        {spikes.slice(0, 6).map((s, i) => {
          const high = s.spike_pct >= 70
          return (
            <div key={i} className={`flex items-center gap-3 px-4 py-3 rounded-lg text-sm border-l-4 ${high ? 'bg-red-50 border-red-500' : 'bg-orange-50 border-orange-400'}`}>
              <span className={`font-bold ${high ? 'text-red-700' : 'text-orange-600'}`}>{s.player}</span>
              <span className="text-gray-600">— {s.metric}:</span>
              <span className="font-semibold">{s.current}</span>
              <span className="text-gray-400">vs baseline {s.baseline}</span>
              <span className={`ml-auto font-bold ${high ? 'text-red-600' : 'text-orange-500'}`}>{s.spike_pct > 0 ? '+' : ''}{s.spike_pct.toFixed(1)}%</span>
            </div>
          )
        })}
      </div>
    </div>
  )
}
