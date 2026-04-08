import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import AppShell from '../components/layout/AppShell'
import FileDropZone from '../components/upload/FileDropZone'
import ConfigPanel from '../components/analysis/ConfigPanel'
import MetricCards from '../components/analysis/MetricCards'
import SpikeAlerts from '../components/analysis/SpikeAlerts'
import AnalysisTabs from '../components/analysis/AnalysisTabs'
import SummaryPanel from '../components/analysis/SummaryPanel'
import UploadHistoryTable from '../components/upload/UploadHistoryTable'
import { useAuth } from '../context/AuthContext'
import { useTeam } from '../context/TeamContext'
import { useAnalysis } from '../hooks/useAnalysis'
import { previewFile, analyzeFile } from '../api/uploads'

function StepHeader({ n, title }: { n: number; title: string }) {
  return (
    <div className="flex items-center gap-3 mb-4">
      <span className="w-7 h-7 rounded-full bg-[#1A5276] text-white text-xs font-bold flex items-center justify-center">{n}</span>
      <span className="text-xs font-bold text-[#1A5276] uppercase tracking-widest">{title}</span>
      <div className="flex-1 h-px bg-[#D6EAF8]" />
    </div>
  )
}

export default function DashboardPage() {
  const { user } = useAuth()
  const { team, refreshTeam, triggerReportsRefresh } = useTeam()
  const navigate = useNavigate()
  const { state, dispatch } = useAnalysis()
  const [uploadError, setUploadError] = useState<string | null>(null)

  useEffect(() => {
    refreshTeam().then(t => { if (!t) navigate('/onboarding') })
  }, [])

  const handleFile = async (file: File, activityType: string) => {
    setUploadError(null)
    dispatch({ type: 'START_PREVIEW' })
    try {
      const res = await previewFile(file)
      dispatch({ type: 'PREVIEW_DONE', file, preview: { ...res.data, _activityType: activityType } as any })
    } catch (err: any) {
      dispatch({ type: 'RESET' })
      setUploadError(err.response?.data?.detail || err.message || 'Could not reach the backend. Is it running?')
    }
  }

  const handleAnalyze = async (config: any) => {
    if (state.phase !== 'configuring' && state.phase !== 'done') return
    const file = (state as any).file
    const preview = (state as any).preview
    setUploadError(null)
    dispatch({ type: 'START_ANALYZE' })
    try {
      const res = await analyzeFile({
        file,
        activity_type: preview._activityType || 'Practice',
        player_col: config.playerCol,
        filter_col: config.filterCol,
        filter_values: config.filterValues,
        selected_cols: config.selectedCols,
        save_baseline: config.saveBaseline,
        use_ai_summary: config.useAI,
      })
      dispatch({ type: 'ANALYZE_DONE', result: res.data })
      triggerReportsRefresh()
    } catch (err: any) {
      dispatch({ type: 'PREVIEW_DONE', file, preview })
      setUploadError(err.response?.data?.detail || err.message || 'Analysis failed.')
    }
  }

  const preview = (state as any).preview
  const result = (state as any).result

  return (
    <AppShell>
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-[#1A5276]">Performance Analysis</h1>
          <p className="text-sm text-gray-400 mt-0.5">Welcome back, {user?.full_name}</p>
        </div>
        {team && (
          <div className="bg-[#1A5276] text-white text-sm font-semibold px-4 py-1.5 rounded-full">
            {team.name}
          </div>
        )}
      </div>

      {/* Step 1: Upload */}
      <StepHeader n={1} title="Upload Data File" />
      <div className="mb-8">
        <FileDropZone onFile={handleFile} loading={state.phase === 'previewing'} />
        {state.phase === 'previewing' && (
          <p className="text-xs text-gray-400 mt-2 animate-pulse">Reading file…</p>
        )}
        {uploadError && (
          <div className="mt-3 text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-4 py-2">
            ⚠ {uploadError}
          </div>
        )}
        {preview && (
          <div className="mt-3 text-sm text-[#148F77] font-medium">
            ✓ Loaded <strong>{preview.filename}</strong> — {preview.row_count.toLocaleString()} rows · {preview.col_count} columns
          </div>
        )}
      </div>

      {/* Step 2: Configure */}
      {(state.phase === 'configuring' || state.phase === 'analyzing' || state.phase === 'done') && (
        <>
          <StepHeader n={2} title="Configure Analysis" />
          <ConfigPanel
            preview={preview}
            onAnalyze={handleAnalyze}
            loading={state.phase === 'analyzing'}
          />
        </>
      )}

      {/* Step 3: Results */}
      {state.phase === 'done' && result && (
        <>
          <StepHeader n={3} title="Results" />
          <MetricCards stats={result.stats} metrics={Object.keys(result.stats.overall)} />
          <SpikeAlerts spikes={result.stats.spikes || []} />
          <AnalysisTabs stats={result.stats} metrics={Object.keys(result.stats.overall)} />
        </>
      )}

      {/* Step 4: Summary */}
      {state.phase === 'done' && result?.summary && (
        <>
          <StepHeader n={4} title="Performance Summary" />
          <SummaryPanel summary={result.summary} />
        </>
      )}

      {/* Upload history */}
      {(state.phase === 'done' || state.phase === 'configuring') && (
        <UploadHistoryTable />
      )}
    </AppShell>
  )
}
