"""Hermes Analytics — backend API routes.

Provides aggregated session analytics by querying the SessionDB directly.
Mounted at /api/plugins/hermes-analytics/ by the dashboard plugin system.
"""

import sqlite3
import time
from pathlib import Path
from fastapi import APIRouter

router = APIRouter()

DB_PATH = Path.home() / ".hermes" / "state.db"


def _get_conn():
    conn = sqlite3.connect(str(DB_PATH), timeout=5.0)
    conn.row_factory = sqlite3.Row
    return conn


@router.get("/overview")
async def overview():
    """High-level stats: total sessions, tokens, cost, active models."""
    conn = _get_conn()
    try:
        row = conn.execute("""
            SELECT
                COUNT(*) as total_sessions,
                COALESCE(SUM(message_count), 0) as total_messages,
                COALESCE(SUM(tool_call_count), 0) as total_tool_calls,
                COALESCE(SUM(input_tokens), 0) as total_input_tokens,
                COALESCE(SUM(output_tokens), 0) as total_output_tokens,
                COALESCE(SUM(reasoning_tokens), 0) as total_reasoning_tokens,
                COALESCE(SUM(cache_read_tokens), 0) as total_cache_read_tokens,
                COALESCE(SUM(cache_write_tokens), 0) as total_cache_write_tokens,
                COALESCE(SUM(estimated_cost_usd), 0) as total_estimated_cost,
                COALESCE(SUM(actual_cost_usd), 0) as total_actual_cost,
                COUNT(DISTINCT model) as unique_models,
                COUNT(DISTINCT source) as unique_sources,
                COALESCE(AVG(message_count), 0) as avg_messages_per_session,
                MIN(started_at) as first_session_at,
                MAX(started_at) as last_session_at
            FROM sessions
            WHERE parent_session_id IS NULL
        """).fetchone()
        return dict(row)
    finally:
        conn.close()


@router.get("/activity-heatmap")
async def activity_heatmap():
    """Daily session counts for the last 180 days, for a GitHub-style heatmap."""
    conn = _get_conn()
    try:
        cutoff = time.time() - (180 * 86400)
        rows = conn.execute("""
            SELECT
                DATE(started_at, 'unixepoch') as day,
                COUNT(*) as count,
                COALESCE(SUM(message_count), 0) as messages,
                COALESCE(SUM(input_tokens + output_tokens), 0) as tokens
            FROM sessions
            WHERE parent_session_id IS NULL AND started_at >= ?
            GROUP BY day
            ORDER BY day
        """, (cutoff,)).fetchall()
        return {"days": [dict(r) for r in rows]}
    finally:
        conn.close()


@router.get("/model-usage")
async def model_usage():
    """Model usage breakdown: sessions, tokens, cost per model."""
    conn = _get_conn()
    try:
        rows = conn.execute("""
            SELECT
                COALESCE(model, 'unknown') as model,
                COUNT(*) as session_count,
                COALESCE(SUM(message_count), 0) as total_messages,
                COALESCE(SUM(input_tokens), 0) as input_tokens,
                COALESCE(SUM(output_tokens), 0) as output_tokens,
                COALESCE(SUM(reasoning_tokens), 0) as reasoning_tokens,
                COALESCE(SUM(input_tokens + output_tokens), 0) as total_tokens,
                COALESCE(SUM(estimated_cost_usd), 0) as estimated_cost,
                COALESCE(SUM(actual_cost_usd), 0) as actual_cost
            FROM sessions
            WHERE parent_session_id IS NULL
            GROUP BY model
            ORDER BY total_tokens DESC
        """).fetchall()
        return {"models": [dict(r) for r in rows]}
    finally:
        conn.close()


@router.get("/source-breakdown")
async def source_breakdown():
    """Session counts by source (cli, telegram, discord, api, etc.)."""
    conn = _get_conn()
    try:
        rows = conn.execute("""
            SELECT
                source,
                COUNT(*) as session_count,
                COALESCE(SUM(message_count), 0) as total_messages,
                COALESCE(SUM(input_tokens + output_tokens), 0) as total_tokens
            FROM sessions
            WHERE parent_session_id IS NULL
            GROUP BY source
            ORDER BY session_count DESC
        """).fetchall()
        return {"sources": [dict(r) for r in rows]}
    finally:
        conn.close()


@router.get("/token-timeline")
async def token_timeline():
    """Daily token usage for line chart — last 90 days."""
    conn = _get_conn()
    try:
        cutoff = time.time() - (90 * 86400)
        rows = conn.execute("""
            SELECT
                DATE(started_at, 'unixepoch') as day,
                COALESCE(SUM(input_tokens), 0) as input_tokens,
                COALESCE(SUM(output_tokens), 0) as output_tokens,
                COALESCE(SUM(reasoning_tokens), 0) as reasoning_tokens,
                COALESCE(SUM(cache_read_tokens), 0) as cache_read_tokens,
                COUNT(*) as session_count,
                COALESCE(SUM(estimated_cost_usd), 0) as estimated_cost
            FROM sessions
            WHERE parent_session_id IS NULL AND started_at >= ?
            GROUP BY day
            ORDER BY day
        """, (cutoff,)).fetchall()
        return {"timeline": [dict(r) for r in rows]}
    finally:
        conn.close()


@router.get("/cost-timeline")
async def cost_timeline():
    """Daily cost tracking for the last 90 days."""
    conn = _get_conn()
    try:
        cutoff = time.time() - (90 * 86400)
        rows = conn.execute("""
            SELECT
                DATE(started_at, 'unixepoch') as day,
                COALESCE(SUM(estimated_cost_usd), 0) as estimated_cost,
                COALESCE(SUM(actual_cost_usd), 0) as actual_cost,
                COUNT(*) as session_count
            FROM sessions
            WHERE parent_session_id IS NULL AND started_at >= ?
            GROUP BY day
            ORDER BY day
        """, (cutoff,)).fetchall()
        return {"timeline": [dict(r) for r in rows]}
    finally:
        conn.close()


@router.get("/recent-sessions")
async def recent_sessions(limit: int = 25, offset: int = 0, source: str = None):
    """Recent sessions with key metadata."""
    conn = _get_conn()
    try:
        params = []
        where = "WHERE parent_session_id IS NULL"
        if source:
            where += " AND source = ?"
            params.append(source)
        params.extend([limit, offset])
        rows = conn.execute(f"""
            SELECT
                id, source, model, title, started_at, ended_at,
                end_reason, message_count, tool_call_count,
                input_tokens, output_tokens, reasoning_tokens,
                estimated_cost_usd, actual_cost_usd,
                api_call_count
            FROM sessions
            {where}
            ORDER BY started_at DESC
            LIMIT ? OFFSET ?
        """, params).fetchall()
        return {"sessions": [dict(r) for r in rows]}
    finally:
        conn.close()


@router.get("/hourly-distribution")
async def hourly_distribution():
    """Session distribution by hour of day (UTC)."""
    conn = _get_conn()
    try:
        rows = conn.execute("""
            SELECT
                CAST(strftime('%H', started_at, 'unixepoch') AS INTEGER) as hour,
                COUNT(*) as count
            FROM sessions
            WHERE parent_session_id IS NULL
            GROUP BY hour
            ORDER BY hour
        """).fetchall()
        dist = {i: 0 for i in range(24)}
        for r in rows:
            dist[r["hour"]] = r["count"]
        return {"hours": [{"hour": h, "count": c} for h, c in sorted(dist.items())]}
    finally:
        conn.close()
