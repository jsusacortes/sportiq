import BarChartByPlayer from './BarChartByPlayer'

const COLORS = ['#1A5276','#148F77','#CA6F1E','#C0392B','#6C3483','#D4AC0D']

interface Props {
  byPlayer: Record<string, Record<string, { mean: number; max: number; total: number }>>
  metrics: string[]
}

export default function MultiMetricOverview({ byPlayer, metrics }: Props) {
  const cols = metrics.slice(0, 6)
  return (
    <div className="grid grid-cols-2 gap-6">
      {cols.map((metric, i) => (
        <div key={metric} className="bg-white rounded-xl p-4 shadow-sm">
          <BarChartByPlayer byPlayer={byPlayer} metric={metric} color={COLORS[i % COLORS.length]} title={metric} />
        </div>
      ))}
    </div>
  )
}
