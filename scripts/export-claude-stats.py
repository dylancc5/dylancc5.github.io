#!/usr/bin/env python3
"""Export a small, public-safe summary of local Claude Code usage to data/claude.json.

Reads ~/.claude/stats-cache.json (kept by Claude Code on this machine) and writes only
totals and per-day counts for the trailing 12 months: no prompts, file names or project names.

Run from the repo root when you want fresh numbers:  python3 scripts/export-claude-stats.py
"""
import datetime
import json
import os
import pathlib

src = pathlib.Path.home() / ".claude" / "stats-cache.json"
out = pathlib.Path(__file__).resolve().parent.parent / "data" / "claude.json"
d = json.loads(src.read_text())

last = datetime.date.fromisoformat(d["lastComputedDate"])
since = last - datetime.timedelta(days=364)
activity = [x for x in d["dailyActivity"] if datetime.date.fromisoformat(x["date"]) >= since]
if len(activity) < len(d["dailyActivity"]):
    raise SystemExit("The cache now reaches back more than 12 months, and its token totals (modelUsage) are all-time only. Window the tokens before exporting.")
daily = {x["date"]: x for x in activity}
dates = sorted(datetime.date.fromisoformat(k) for k in daily)
first = dates[0]
sessions = sum(x["sessionCount"] for x in activity)

# calendar: one list of 7 daily message counts per week, weeks starting on Sunday
start = first - datetime.timedelta(days=(first.weekday() + 1) % 7)
weeks, cur = [], start
while cur <= last:
    weeks.append([daily.get((cur + datetime.timedelta(days=i)).isoformat(), {}).get("messageCount", 0) for i in range(7)])
    cur += datetime.timedelta(days=7)

streak = best = 1
for a, b in zip(dates, dates[1:]):
    streak = streak + 1 if (b - a).days == 1 else 1
    best = max(best, streak)

per_week = {}
for x in activity:
    day = datetime.date.fromisoformat(x["date"])
    monday = day - datetime.timedelta(days=day.weekday())
    per_week[monday] = per_week.get(monday, 0) + x["sessionCount"]

tokens = sum(
    v.get("inputTokens", 0) + v.get("outputTokens", 0) + v.get("cacheReadInputTokens", 0) + v.get("cacheCreationInputTokens", 0)
    for v in d["modelUsage"].values()
)
skills_dir = pathlib.Path.home() / ".claude" / "skills"
skills = sum(1 for p in skills_dir.iterdir() if p.is_dir()) if skills_dir.exists() else 0

summary = {
    "updated": d["lastComputedDate"],
    "first": first.isoformat(),
    "sessions": sessions,
    "messages": sum(x["messageCount"] for x in activity),
    "toolCalls": sum(x.get("toolCallCount", 0) for x in activity),
    "activeDays": len(daily),
    "sessionsPerWeek": round(sessions / max(1, (last - first).days / 7)),
    "longestStreakDays": best,
    "busiestWeekSessions": max(per_week.values()),
    "tokens": tokens,
    "skills": skills,
    "start": start.isoformat(),
    "weeks": weeks,
    "hours": [d["hourCounts"].get(str(h), 0) for h in range(24)],
}
out.write_text(json.dumps(summary, separators=(",", ":")) + "\n")
print(f"wrote {out.relative_to(out.parent.parent)}: {summary['sessions']} sessions, {tokens / 1e9:.1f}B tokens, streak {best} days")
