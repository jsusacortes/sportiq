import os
import json
import anthropic
from dotenv import load_dotenv

load_dotenv()

client = anthropic.Anthropic(api_key=os.getenv("ANTHROPIC_API_KEY"))

def build_prompt(stats, selected_cols, activity_type, team_name, sport):
    lines = [
        f"You are a sports performance analyst summarizing GPS/performance data for {team_name} ({sport}).",
        f"Activity type: {activity_type}.",
        f"Metrics analyzed: {', '.join(selected_cols)}.",
        "",
        "OVERALL STATS:",
    ]

    for metric, s in stats.get('overall', {}).items():
        lines.append(
            f"  {metric}: avg={s['mean']}, max={s['max']}, min={s['min']}, std={s['std']}"
        )

    if 'by_player' in stats:
        lines.append("")
        lines.append("TOP PERFORMERS (by average per metric):")
        for metric in list(stats['overall'].keys())[:4]:
            ranked = sorted(
                [(p, d[metric]['mean']) for p, d in stats['by_player'].items() if metric in d],
                key=lambda x: x[1], reverse=True
            )[:3]
            if ranked:
                top = ', '.join(f"{p} ({v})" for p, v in ranked)
                lines.append(f"  {metric}: {top}")

    if 'spikes' in stats and stats['spikes']:
        lines.append("")
        lines.append("LOAD SPIKES vs SEASON BASELINE (≥40% above average):")
        for s in stats['spikes'][:5]:
            lines.append(
                f"  {s['player']} — {s['metric']}: {s['current']} vs baseline {s['baseline']} ({s['spike_pct']:+.1f}%)"
            )

    lines += [
        "",
        "Write a concise coaching summary (3–5 short paragraphs) covering:",
        "1. Overall team workload and intensity",
        "2. Standout performers",
        "3. Any load spikes or injury risk flags",
        "4. One actionable recommendation for the coaching staff",
        "",
        "Use plain English. Avoid jargon. Be direct and specific.",
    ]

    return "\n".join(lines)

def get_ai_summary(stats, selected_cols, activity_type, team_name, sport):
    prompt = build_prompt(stats, selected_cols, activity_type, team_name, sport)
    message = client.messages.create(
        model="claude-sonnet-4-6",
        max_tokens=1024,
        messages=[{"role": "user", "content": prompt}]
    )
    return message.content[0].text
