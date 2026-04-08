import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ReferenceLine, Cell, ResponsiveContainer } from 'recharts'
import type { Spike } from '../../types'

export default function SpikeChart({ spikes }: { spikes: Spike[] }) {
  const data = spikes.slice(0, 10).map(s => ({
    label: `${s.player.split(' ')[0]} · ${s.metric}`,
    pct: s.spike_pct,
    player: s.player,
    metric: s.metric,
  })).reverse()

  return (
    <div>
      <div className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Load Spikes vs Season Baseline</div>
      <ResponsiveContainer width="100%" height={Math.max(200, data.length * 40)}>
        <BarChart data={data} layout="vertical" margin={{ top: 4, right: 40, bottom: 4, left: 120 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" horizontal={false} />
          <XAxis type="number" unit="%" tick={{ fontSize: 10 }} />
          <YAxis type="category" dataKey="label" tick={{ fontSize: 10 }} width={115} />
          <Tooltip formatter={(v: any) => [`${Number(v).toFixed(1)}% above baseline`, 'Spike']} />
          <ReferenceLine x={40} stroke="#E67E22" strokeDasharray="4 2" label={{ value: 'Elevated', fontSize: 9, fill: '#E67E22' }} />
          <ReferenceLine x={70} stroke="#C0392B" strokeDasharray="4 2" label={{ value: 'High Risk', fontSize: 9, fill: '#C0392B' }} />
          <Bar dataKey="pct" radius={[0, 3, 3, 0]}>
            {data.map((d, i) => (
              <Cell key={i} fill={d.pct >= 70 ? '#C0392B' : '#E67E22'} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}
