import json
import io
from fastapi import APIRouter, UploadFile, File, Form, Depends, HTTPException
from database import (get_team_by_user, save_upload, get_team_uploads,
                      get_baselines, save_baselines, save_report)
from analyzer import (get_numeric_columns, get_all_columns,
                      detect_player_column, detect_group_columns,
                      compute_stats, build_baseline_dict)
from auth import get_current_user_id
import pandas as pd

router = APIRouter(prefix="/uploads", tags=["uploads"])


def _parse_file(filename: str, content: bytes) -> pd.DataFrame:
    """Parse uploaded file bytes into a DataFrame."""
    name = filename.lower()
    buf = io.BytesIO(content)
    if name.endswith('.csv'):
        return pd.read_csv(buf)
    elif name.endswith(('.xlsx', '.xls')):
        return pd.read_excel(buf, engine='openpyxl')
    else:
        raise ValueError("Unsupported file type. Please upload CSV or Excel.")


def _build_summary(stats, selected_cols, activity_type, team_name, sport):
    lines = [f"**{team_name} · {activity_type} Performance Summary**\n"]
    overall = stats["overall"]

    lines.append("**Team Workload**")
    for col in selected_cols[:4]:
        s = overall.get(col, {})
        lines.append(f"- {col}: avg {s.get('mean','—')}, peak {s.get('max','—')}, min {s.get('min','—')}")

    if "by_player" in stats:
        lines.append("\n**Standout Performers**")
        for metric in selected_cols[:3]:
            ranked = sorted(
                [(p, d[metric]["mean"]) for p, d in stats["by_player"].items() if metric in d],
                key=lambda x: x[1], reverse=True,
            )[:3]
            if ranked:
                top = ", ".join(f"{p} ({v})" for p, v in ranked)
                lines.append(f"- {metric}: {top}")

    spikes = stats.get("spikes", [])
    if spikes:
        lines.append("\n**⚠️ Load Spike Flags**")
        for sp in spikes[:5]:
            lines.append(
                f"- {sp['player']} — {sp['metric']}: {sp['current']} "
                f"({sp['spike_pct']:+.1f}% above baseline of {sp['baseline']})"
            )
        lines.append("\n*Recommendation: Monitor flagged players. Consider reducing intensity for spikes ≥70%.*")
    else:
        lines.append("\n*All players within normal load ranges.*")

    return "\n".join(lines)


@router.post("/preview")
async def preview(file: UploadFile = File(...)):
    try:
        content = await file.read()
        df = _parse_file(file.filename or "upload.csv", content)
    except Exception as e:
        raise HTTPException(status_code=422, detail=str(e))
    return {
        "filename": file.filename,
        "row_count": len(df),
        "col_count": len(df.columns),
        "columns": {
            "all": get_all_columns(df),
            "numeric": get_numeric_columns(df),
            "group": detect_group_columns(df),
        },
        "detected_player_col": detect_player_column(df),
    }


@router.post("/analyze")
async def analyze(
    file: UploadFile = File(...),
    activity_type: str = Form("Practice"),
    player_col: str = Form(""),
    filter_col: str = Form(""),
    filter_values: str = Form("[]"),
    selected_cols: str = Form("[]"),
    save_baseline: str = Form("false"),
    use_ai_summary: str = Form("false"),
    user_id: int = Depends(get_current_user_id),
):
    team = get_team_by_user(user_id)
    if not team:
        raise HTTPException(status_code=404, detail="Team not found.")

    try:
        content = await file.read()
        df = _parse_file(file.filename or "upload.csv", content)
    except Exception as e:
        raise HTTPException(status_code=422, detail=str(e))

    player_col = player_col.strip() or None
    filter_col = filter_col.strip() or None
    cols = json.loads(selected_cols)
    fvals = json.loads(filter_values)

    if filter_col and fvals:
        df = df[df[filter_col].isin(fvals)]

    if not cols:
        cols = get_numeric_columns(df)[:8]

    baselines = get_baselines(team["id"]) if player_col else {}
    stats = compute_stats(df, cols, player_col, baselines)

    baseline_saved = False
    if save_baseline == "true" and player_col:
        bd = build_baseline_dict(df, player_col, cols)
        save_baselines(team["id"], bd)
        baseline_saved = True

    upload_id = save_upload(team["id"], file.filename, activity_type, cols)
    summary = _build_summary(stats, cols, activity_type, team["name"], team["sport"])

    if use_ai_summary == "true":
        try:
            from ai_explainer import get_ai_summary
            summary = get_ai_summary(stats, cols, activity_type, team["name"], team["sport"])
        except Exception:
            pass

    save_report(team["id"], upload_id, f"{activity_type} — {file.filename}", summary)

    return {
        "upload_id": upload_id,
        "filename": file.filename,
        "stats": stats,
        "summary": summary,
        "baseline_saved": baseline_saved,
    }


@router.get("/history")
def history(user_id: int = Depends(get_current_user_id)):
    team = get_team_by_user(user_id)
    if not team:
        raise HTTPException(status_code=404, detail="Team not found.")
    rows = get_team_uploads(team["id"])
    return [{"id": r[0], "filename": r[1], "activity_type": r[2], "uploaded_at": r[3]} for r in rows]
