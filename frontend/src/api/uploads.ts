import client from './client'
import type { PreviewResult, AnalysisResult, UploadRecord } from '../types'

export const previewFile = (file: File) => {
  const form = new FormData()
  form.append('file', file)
  return client.post<PreviewResult>('/uploads/preview', form)
}

export interface AnalyzeParams {
  file: File
  activity_type: string
  player_col: string
  filter_col: string
  filter_values: string[]
  selected_cols: string[]
  save_baseline: boolean
  use_ai_summary: boolean
}

export const analyzeFile = (params: AnalyzeParams) => {
  const form = new FormData()
  form.append('file', params.file)
  form.append('activity_type', params.activity_type)
  form.append('player_col', params.player_col)
  form.append('filter_col', params.filter_col)
  form.append('filter_values', JSON.stringify(params.filter_values))
  form.append('selected_cols', JSON.stringify(params.selected_cols))
  form.append('save_baseline', String(params.save_baseline))
  form.append('use_ai_summary', String(params.use_ai_summary))
  return client.post<AnalysisResult>('/uploads/analyze', form)
}

export const getHistory = () => client.get<UploadRecord[]>('/uploads/history')
