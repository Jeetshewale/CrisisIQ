import asyncio
import json
import time

from . import crewai_client
from .config import settings
from .database import SessionLocal
from .models import Report, now_iso
from .ws_manager import manager


async def poll_report(report_id: str, kickoff_id: str) -> None:
    """Polls CrewAI's /status endpoint until the crew finishes, times out, or fails.

    Runs as a fire-and-forget asyncio task kicked off right after /kickoff succeeds.
    """
    start = time.monotonic()

    while True:
        elapsed = time.monotonic() - start
        if elapsed > settings.CREWAI_POLL_TIMEOUT_SECONDS:
            _finalize(report_id, status="timed_out", error="Polling timed out waiting for CrewAI result.")
            await _broadcast(report_id)
            return

        try:
            payload = await crewai_client.get_status(kickoff_id)
        except Exception as exc:  # network hiccup - keep retrying until timeout
            await asyncio.sleep(settings.CREWAI_POLL_INTERVAL_SECONDS)
            continue

        state = crewai_client.extract_state(payload)

        if crewai_client.is_success(state):
            result = crewai_client.extract_result(payload)
            _finalize(report_id, status="completed", result=result)
            await _broadcast(report_id)
            return

        if crewai_client.is_failure(state):
            _finalize(report_id, status="failed", error=json.dumps(payload)[:2000])
            await _broadcast(report_id)
            return

        # still running -- update status so the dashboard can show "in progress"
        _update_status(report_id, "running")
        await _broadcast(report_id)
        await asyncio.sleep(settings.CREWAI_POLL_INTERVAL_SECONDS)


def _safe_parse(value):
    if isinstance(value, str):
        try:
            return json.loads(value)
        except json.JSONDecodeError:
            return None
    return None


def _update_status(report_id: str, status: str) -> None:
    db = SessionLocal()
    try:
        report = db.query(Report).filter(Report.id == report_id).first()
        if report and report.status != status:
            report.status = status
            report.updated_at = now_iso()
            db.commit()
    finally:
        db.close()


def _finalize(report_id: str, status: str, result=None, error: str | None = None) -> None:
    db = SessionLocal()
    try:
        report = db.query(Report).filter(Report.id == report_id).first()
        if not report:
            return
        report.status = status
        report.updated_at = now_iso()
        if result is not None:
            report.result_json = result if isinstance(result, str) else json.dumps(result)
            parsed = result if isinstance(result, dict) else _safe_parse(result)
            location = (parsed or {}).get("location") if isinstance(parsed, dict) else None
            if isinstance(location, dict):
                report.lat = location.get("lat")
                report.lng = location.get("lng")
        if error is not None:
            report.error_message = error
        db.commit()
    finally:
        db.close()


async def _broadcast(report_id: str) -> None:
    db = SessionLocal()
    try:
        report = db.query(Report).filter(Report.id == report_id).first()
        if not report:
            return
        await manager.broadcast(
            {
                "type": "report_update",
                "report_id": report.id,
                "status": report.status,
                "updated_at": report.updated_at,
            }
        )
    finally:
        db.close()
