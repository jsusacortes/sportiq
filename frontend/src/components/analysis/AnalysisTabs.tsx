import { useState } from 'react'
import type { AnalysisStats } from '../../types'
import MultiMetricOverview from '../charts/MultiMetricOverview'
import DistributionChart from '../charts/DistributionChart'
import SpikeChart from '../charts/SpikeChart'

const TABS = ['Overview', 'Distributions', 'Spike Analysis']

interface Props {
  stats: AnalysisStats
  metrics: string[]
}

export default function AnalysisTabs({ stats, metrics }: Props) {
  const [tab, setTab] = useState(0)

  return (
    <div className="bg-white rounded-xl shadow-sm overflow-hidden mb-6">
      {/* Tab bar */}
      <div className="flex border-b border-gray-100">
        {TABS.map((t, i) => (
          <button key={t} onClick={() => setTab(i)}
            className={`px-6 py-3.5 text-sm font-semibold transition-colors ${tab === i ? 'text-[#1A5276] border-b-2 border-[#1A5276]' : 'text-gray-400 hover:text-gray-600'}`}>
            {t}
          </button>
        ))}
      </div>

      <div className="p-6">
        {tab === 0 && (
          stats.by_player
            ? <MultiMetricOverview byPlayer={stats.by_player} metrics={metrics} />
            : <p className="text-sm text-gray-400">Select a player column to see the overview chart.</p>
        )}

        {tab === 1 && (
          stats.by_player
            ? <div className="grid grid-cols-2 gap-6">
                {metrics.slice(0, 4).map(m => (
                  <div key={m} className="bg-[#F8F9FA] rounded-xl p-4">
                    <DistributionChart byPlayer={stats.by_player!} metric={m} />
                  </div>
                ))}
              </div>
            : <p className="text-sm text-gray-400">Select a player column to see distributions.</p>
        )}

        {tab === 2 && (
          stats.spikes && stats.spikes.length > 0
            ? <SpikeChart spikes={stats.spikes} />
            : stats.by_player
              ? <div className="text-center py-8 text-[#148F77] font-medium">✓ All players within normal load ranges — no spikes detected.</div>
              : <p className="text-sm text-gray-400 text-center py-8">Save a baseline session first to enable spike detection.</p>
        )}
      </div>
    </div>
  )
}
