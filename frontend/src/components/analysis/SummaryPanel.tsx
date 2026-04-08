interface Props {
  summary: string
  onRegenerate?: (useAI: boolean) => void
  loading?: boolean
}

function renderSummary(text: string) {
  return text.split('\n').map((line, i) => {
    const bold = line.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    if (line.startsWith('- ')) return <li key={i} className="ml-4" dangerouslySetInnerHTML={{ __html: bold.slice(2) }} />
    if (line.startsWith('*') && line.endsWith('*')) return <p key={i} className="text-sm text-gray-500 italic" dangerouslySetInnerHTML={{ __html: bold }} />
    if (line.trim() === '') return <br key={i} />
    return <p key={i} dangerouslySetInnerHTML={{ __html: bold }} />
  })
}

export default function SummaryPanel({ summary, loading }: Props) {
  return (
    <div className="bg-white rounded-xl shadow-sm border-l-4 border-[#148F77] p-6 mb-6">
      <div className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-4">Performance Summary</div>
      {loading
        ? <div className="text-sm text-gray-400 animate-pulse">Generating summary…</div>
        : <div className="text-sm text-gray-700 leading-relaxed space-y-1">{renderSummary(summary)}</div>
      }
    </div>
  )
}
