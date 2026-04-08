import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ReferenceLine, ResponsiveContainer } from 'recharts'

interface Props {
  byPlayer: Record<string, Record<string, { mean: number; max: number; total: number }>>
  metric: string
  color?: string
  title?: string
}

export default function BarChartByPlayer({ byPlayer, metric, color = '#1A5276', title }: Props) {
  const data = Object.entries(byPlayer)
    .filter(([, d]) => metric in d)
    .map(([player, d]) => ({ player: player.split(' ')[0], fullName: player, value: d[metric].total }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 15)

  if (data.length === 0) return null

  const avg = data.reduce((s, d) => s + d.value, 0) / data.length

  return (
    <div>
      {title && <div className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">{title}</div>}
      <ResponsiveContainer width="100%" height={220}>
        <BarChart data={data} margin={{ top: 4, right: 8, bottom: 40, left: 8 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
          <XAxis dataKey="player" tick={{ fontSize: 10 }} angle={-30} textAnchor="end" />
          <YAxis tick={{ fontSize: 10 }} />
          <Tooltip
            formatter={(val: any) => [Number(val).toFixed(1), metric]}
            labelFormatter={(l, p) => p?.[0]?.payload?.fullName || l}
          />
          <ReferenceLine y={avg} stroke="#666" strokeDasharray="4 2" label={{ value: `Avg: ${avg.toFixed(1)}`, fontSize: 10, fill: '#666' }} />
          <Bar dataKey="value" fill={color} radius={[3, 3, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}
