import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ReferenceLine, ResponsiveContainer } from 'recharts'

interface Bin { range: string; low: number; high: number; count: number }

interface Props {
  byPlayer: Record<string, Record<string, { total: number }>>
  metric: string
}

function buildBins(values: number[], numBins = 12): Bin[] {
  if (values.length === 0) return []
  const min = Math.min(...values)
  const max = Math.max(...values)
  if (min === max) return [{ range: `${min.toFixed(1)}`, low: min, high: min, count: values.length }]
  const binSize = (max - min) / numBins
  const bins: Bin[] = Array.from({ length: numBins }, (_, i) => ({
    range: `${(min + i * binSize).toFixed(0)}`,
    low: min + i * binSize,
    high: min + (i + 1) * binSize,
    count: 0,
  }))
  values.forEach(v => {
    const idx = Math.min(Math.floor((v - min) / binSize), numBins - 1)
    bins[idx].count++
  })
  return bins
}

export default function DistributionChart({ byPlayer, metric }: Props) {
  const values = Object.values(byPlayer)
    .filter(d => metric in d)
    .map(d => d[metric].total)

  if (values.length === 0) return null

  const bins = buildBins(values)
  const mean = values.reduce((s, v) => s + v, 0) / values.length
  const std = Math.sqrt(values.reduce((s, v) => s + (v - mean) ** 2, 0) / values.length)

  const meanBin = bins.find(b => b.low <= mean && mean < b.high)?.range
  const sdBin = bins.find(b => b.low <= mean + std && mean + std < b.high)?.range

  return (
    <div>
      <div className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">{metric} — Distribution</div>
      <ResponsiveContainer width="100%" height={180}>
        <BarChart data={bins} margin={{ top: 4, right: 8, bottom: 4, left: 8 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
          <XAxis dataKey="range" tick={{ fontSize: 9 }} />
          <YAxis tick={{ fontSize: 9 }} />
          <Tooltip formatter={(v: any) => [v, 'Players']} />
          {meanBin && <ReferenceLine x={meanBin} stroke="#333" strokeDasharray="4 2"
            label={{ value: `Mean: ${mean.toFixed(1)}`, fontSize: 9, fill: '#333' }} />}
          {sdBin && <ReferenceLine x={sdBin} stroke="#E67E22" strokeDasharray="3 2"
            label={{ value: '+1SD', fontSize: 9, fill: '#E67E22' }} />}
          <Bar dataKey="count" fill="#148F77" radius={[2, 2, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}
