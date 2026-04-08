export interface User {
  id: number
  email: string
  full_name: string
  role: string
}

export interface Team {
  id: number
  user_id: number
  name: string
  sport: string
  level: string
  country: string
  num_athletes: number
  phone: string
  created_at: string
}

export interface MetricStats {
  mean: number
  max: number
  min: number
  std: number
  total: number
}

export interface PlayerMetricStats {
  mean: number
  max: number
  total: number
}

export interface Spike {
  player: string
  metric: string
  current: number
  baseline: number
  spike_pct: number
}

export interface AnalysisStats {
  overall: Record<string, MetricStats>
  by_player?: Record<string, Record<string, PlayerMetricStats>>
  spikes?: Spike[]
}

export interface AnalysisResult {
  upload_id: number
  filename: string
  stats: AnalysisStats
  summary: string
  baseline_saved: boolean
}

export interface PreviewResult {
  filename: string
  row_count: number
  col_count: number
  columns: {
    all: string[]
    numeric: string[]
    group: string[]
  }
  detected_player_col: string | null
}

export interface UploadRecord {
  id: number
  filename: string
  activity_type: string
  uploaded_at: string
}

export interface Report {
  id: number
  title: string
  summary: string
  created_at: string
  filename: string | null
}
