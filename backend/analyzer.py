"""
Sport-agnostic GPS data analyzer.

Aggregation rules are based on metric name patterns — no sport-specific code.
Works with any GPS export (Catapult, STATSports, Polar, etc.)
"""

import pandas as pd
import numpy as np
import re

# ── Column classification ─────────────────────────────────────────────────────

MAX_PATTERNS  = [r'\bmax\b', r'\bpeak\b']
MEAN_PATTERNS = [r'per.?min', r'/\s*min', r'\bratio\b', r'percentage',
                 r'\brate\b', r'%', r'\bavg\b', r'\baverage\b']

def classify_column(col_name: str) -> str:
    """Return 'max', 'mean', or 'sum' for a metric column."""
    name = col_name.lower()
    for pattern in MAX_PATTERNS:
        if re.search(pattern, name):
            return 'max'
    for pattern in MEAN_PATTERNS:
        if re.search(pattern, name):
            return 'mean'
    return 'sum'

def classify_columns(df: pd.DataFrame, numeric_cols: list) -> dict:
    """Return {col: 'sum'|'max'|'mean'} for all numeric cols."""
    return {col: classify_column(col) for col in numeric_cols}

# ── Column detection ──────────────────────────────────────────────────────────

def detect_player_column(df: pd.DataFrame) -> str | None:
    candidates = ['player name', 'player', 'name', 'athlete', 'athlete name', 'full name']
    for col in df.columns:
        if col.strip().lower() in candidates:
            return col
    return None

def detect_period_column(df: pd.DataFrame) -> str | None:
    """Find the column that holds period/half/quarter labels."""
    period_keywords = ['period', 'half', 'quarter', 'session', 'set', 'phase', 'interval']
    for col in df.columns:
        name = col.strip().lower()
        if any(kw in name for kw in period_keywords):
            if df[col].nunique() <= 20:
                return col
    # Fallback: any low-cardinality text column that isn't the player column
    player_col = detect_player_column(df)
    for col in df.select_dtypes(exclude='number').columns:
        if col == player_col:
            continue
        n = df[col].nunique()
        if 2 <= n <= 15:
            return col
    return None

def detect_group_columns(df: pd.DataFrame) -> list:
    """Columns usable as filters (position, activity type, etc.)."""
    result = []
    player_col = detect_player_column(df)
    period_col = detect_period_column(df)
    for col in df.select_dtypes(exclude='number').columns:
        if col in (player_col, period_col):
            continue
        if 2 <= df[col].nunique() <= 30:
            result.append(col)
    return result

def get_numeric_columns(df: pd.DataFrame) -> list:
    return df.select_dtypes(include='number').columns.tolist()

def get_all_columns(df: pd.DataFrame) -> list:
    return df.columns.tolist()

# ── Core aggregation ──────────────────────────────────────────────────────────

def _agg_series(series: pd.Series, method: str) -> float:
    s = series.dropna()
    if len(s) == 0:
        return 0.0
    if method == 'max':
        return round(float(s.max()), 2)
    if method == 'mean':
        return round(float(s.mean()), 2)
    return round(float(s.sum()), 2)  # default: sum

def aggregate_player_totals(df: pd.DataFrame, player_col: str,
                             numeric_cols: list, classification: dict) -> pd.DataFrame:
    """
    Collapse period rows into one row per player using correct aggregation.
    Returns a DataFrame indexed by player with one column per metric.
    """
    records = []
    for player, grp in df.groupby(player_col):
        row = {player_col: player}
        for col in numeric_cols:
            method = classification.get(col, 'sum')
            row[col] = _agg_series(grp[col], method)
        records.append(row)
    return pd.DataFrame(records).set_index(player_col)

def aggregate_by_period(df: pd.DataFrame, player_col: str, period_col: str,
                         numeric_cols: list, classification: dict) -> dict:
    """
    Returns {period_name: DataFrame of player totals} for each period.
    """
    result = {}
    for period, grp in df.groupby(period_col):
        result[str(period)] = aggregate_player_totals(
            grp, player_col, numeric_cols, classification
        )
    return result

# ── Stats computation ─────────────────────────────────────────────────────────

def _describe(series: pd.Series) -> dict:
    s = series.dropna()
    if len(s) == 0:
        return {'mean': 0.0, 'max': 0.0, 'min': 0.0, 'std': 0.0, 'total': 0.0}
    return {
        'mean':  round(float(s.mean()), 2),
        'max':   round(float(s.max()),  2),
        'min':   round(float(s.min()),  2),
        'std':   round(float(s.std()),  2),
        'total': round(float(s.sum()),  2),
    }

def compute_stats(df: pd.DataFrame, selected_cols: list,
                  player_col: str | None = None,
                  period_col: str | None = None,
                  baselines: dict | None = None) -> dict:
    """
    Main stats function. Returns:
      - classification : {col: 'sum'|'max'|'mean'}
      - overall        : team-level stats per metric
      - by_player      : per-player totals (if player_col found)
      - by_period      : per-period team stats (if period_col found)
      - spikes         : players ≥40% above their baseline
    """
    numeric_cols = [c for c in selected_cols
                    if pd.api.types.is_numeric_dtype(df[c])]

    classification = classify_columns(df, numeric_cols)
    stats = {'classification': classification}

    # ── Player totals (correct aggregation across periods) ────────────────────
    if player_col and player_col in df.columns:
        player_df = aggregate_player_totals(df, player_col, numeric_cols, classification)
    else:
        player_df = df[numeric_cols].copy()

    # ── Overall team stats (computed on player totals, not raw rows) ──────────
    overall = {}
    for col in numeric_cols:
        overall[col] = _describe(player_df[col])
    stats['overall'] = overall

    # ── Per-player breakdown ──────────────────────────────────────────────────
    if player_col and player_col in df.columns:
        by_player = {}
        for player in player_df.index:
            by_player[str(player)] = {}
            for col in numeric_cols:
                val = player_df.loc[player, col]
                by_player[str(player)][col] = {
                    'value': val,
                    'vs_team_avg': round(
                        ((val - overall[col]['mean']) / overall[col]['mean'] * 100)
                        if overall[col]['mean'] != 0 else 0.0, 1
                    )
                }
        stats['by_player'] = by_player

    # ── Per-period breakdown ──────────────────────────────────────────────────
    if period_col and period_col in df.columns:
        by_period = {}
        for period, grp in df.groupby(period_col):
            period_overall = {}
            if player_col and player_col in df.columns:
                p_df = aggregate_player_totals(grp, player_col, numeric_cols, classification)
            else:
                p_df = grp[numeric_cols]
            for col in numeric_cols:
                period_overall[col] = _describe(p_df[col])
            by_period[str(period)] = period_overall
        stats['by_period'] = by_period

    # ── Spike detection vs baselines ─────────────────────────────────────────
    if baselines and player_col and player_col in df.columns:
        spikes = []
        for player, metrics in stats.get('by_player', {}).items():
            if player not in baselines:
                continue
            for metric, vals in metrics.items():
                baseline = baselines[player].get(metric)
                if baseline and baseline > 0:
                    pct = (vals['value'] - baseline) / baseline * 100
                    if pct >= 40:
                        spikes.append({
                            'player':    player,
                            'metric':    metric,
                            'current':   vals['value'],
                            'baseline':  round(baseline, 2),
                            'spike_pct': round(pct, 1),
                        })
        spikes.sort(key=lambda x: x['spike_pct'], reverse=True)
        stats['spikes'] = spikes

    return stats

# ── Baseline builder ──────────────────────────────────────────────────────────

def build_baseline_dict(df: pd.DataFrame, player_col: str,
                         numeric_cols: list, classification: dict) -> dict:
    """Build {player: {metric: value}} using correct aggregation per metric type."""
    player_df = aggregate_player_totals(df, player_col, numeric_cols, classification)
    result = {}
    for player in player_df.index:
        result[str(player)] = {
            col: float(player_df.loc[player, col])
            for col in numeric_cols
        }
    return result

# ── File loader ───────────────────────────────────────────────────────────────

def load_file(filepath_or_buffer, filename: str = '') -> pd.DataFrame:
    name = filename.lower() if filename else ''
    if name.endswith('.csv'):
        return pd.read_csv(filepath_or_buffer)
    elif name.endswith(('.xlsx', '.xls')):
        return pd.read_excel(filepath_or_buffer, engine='openpyxl')
    else:
        # Try CSV first, then Excel
        try:
            return pd.read_csv(filepath_or_buffer)
        except Exception:
            return pd.read_excel(filepath_or_buffer, engine='openpyxl')
