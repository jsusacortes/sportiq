import { useReducer } from 'react'
import type { PreviewResult, AnalysisResult } from '../types'

type State =
  | { phase: 'idle' }
  | { phase: 'previewing' }
  | { phase: 'configuring'; file: File; preview: PreviewResult }
  | { phase: 'analyzing'; file: File; preview: PreviewResult }
  | { phase: 'done'; file: File; preview: PreviewResult; result: AnalysisResult }

type Action =
  | { type: 'START_PREVIEW' }
  | { type: 'PREVIEW_DONE'; file: File; preview: PreviewResult }
  | { type: 'START_ANALYZE' }
  | { type: 'ANALYZE_DONE'; result: AnalysisResult }
  | { type: 'RESET' }

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case 'START_PREVIEW': return { phase: 'previewing' }
    case 'PREVIEW_DONE': return { phase: 'configuring', file: action.file, preview: action.preview }
    case 'START_ANALYZE':
      if (state.phase === 'configuring' || state.phase === 'done')
        return { phase: 'analyzing', file: (state as any).file, preview: (state as any).preview }
      return state
    case 'ANALYZE_DONE':
      if (state.phase === 'analyzing')
        return { phase: 'done', file: state.file, preview: state.preview, result: action.result }
      return state
    case 'RESET': return { phase: 'idle' }
    default: return state
  }
}

export function useAnalysis() {
  const [state, dispatch] = useReducer(reducer, { phase: 'idle' })
  return { state, dispatch }
}
