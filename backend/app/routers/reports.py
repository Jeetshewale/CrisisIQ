import asyncio
import json

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from .. import crewai_client
from ..auth import get_current_user, require_admin
from ..database import get_db
from ..models import Report, User, now_iso
from ..poller import poll_report
from ..schemas import MapPin, PrioritizeRequest, ReportCreate, ReportOut
from ..ws_manager import manager

router = APIRouter(prefix="/api/reports", tags=["reports"])


def _to_out(report: Report) -> ReportOut:
    result = None
    if report.result_json:
        try:
            result = json.loads(report.result_json)
        except json.JSONDecodeError:
            result = report.result_json
    return ReportOut(
        id=report.id,
        owner_id=report.owner_id,
        raw_report=report.raw_report,
        image_description=report.image_description or "",
        image_url=report.image_url or "",
        transcribed_audio=report.transcribed_audio or "",
        duplicate_count=report.duplicate_count or 0,
        affected_population=report.affected_population or "unknown",
        reporter_location=report.reporter_location or "",
        available_resources=report.available_resources or "",
        reporter_info=report.reporter_info or "anonymous",
        status=report.status,
        kickoff_id=report.kickoff_id,
        error_message=report.error_message,
        result=result,
        lat=report.lat,
        lng=report.lng,
        priority_override=report.priority_override,
        prioritized_by=report.prioritized_by,
        prioritized_note=report.prioritized_note,
        created_at=report.created_at,
        updated_at=report.updated_at,
    )


def _effective_severity(report: Report):
    if report.result_json:
        try:
            return json.loads(report.result_json).get("severity")
        except json.JSONDecodeError:
            return None
    return None


def _effective_type(report: Report):
    if report.result_json:
        try:
            return json.loads(report.result_json).get("incident_type")
        except json.JSONDecodeError:
            return None
    return None


@router.post("", response_model=ReportOut)
async def create_report(
    payload: ReportCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    report = Report(
        owner_id=current_user.id,
        raw_report=payload.raw_report,
        image_description=payload.image_description,
        image_url=payload.image_url,
        transcribed_audio=payload.transcribed_audio,
        duplicate_count=payload.duplicate_count,
        affected_population=payload.affected_population,
        reporter_location=payload.reporter_location,
        available_resources=payload.available_resources,
        reporter_info=payload.reporter_info or current_user.username,
        status="queued",
    )
    db.add(report)
    db.commit()
    db.refresh(report)

    crew_inputs = {
        "raw_report": payload.raw_report,
        "image_description": payload.image_description or "",
        "transcribed_audio": payload.transcribed_audio or "",
        "duplicate_count": str(payload.duplicate_count or 0),
        "affected_population": payload.affected_population or "unknown",
        "reporter_location": payload.reporter_location or "",
        "available_resources": payload.available_resources or "",
        "report_id": report.id,
        "timestamp": now_iso(),
        "reporter_info": payload.reporter_info or current_user.username,
    }

    try:
        kickoff_id = await crewai_client.kickoff(crew_inputs)
    except crewai_client.CrewAIClientError as exc:
        report.status = "failed"
        report.error_message = str(exc)
        db.commit()
        raise HTTPException(status_code=502, detail=f"Failed to start CrewAI crew: {exc}")

    report.kickoff_id = kickoff_id
    report.status = "running"
    db.commit()
    db.refresh(report)

    asyncio.create_task(poll_report(report.id, kickoff_id))

    return _to_out(report)


@router.get("", response_model=list[ReportOut])
def list_reports(db: Session = Depends(get_db), _admin: User = Depends(require_admin)):
    """Full incident list -- admin only."""
    reports = db.query(Report).order_by(Report.created_at.desc()).all()
    return [_to_out(r) for r in reports]


@router.get("/mine", response_model=list[ReportOut])
def list_my_reports(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    """A regular user's own submitted reports and their status."""
    reports = (
        db.query(Report)
        .filter(Report.owner_id == current_user.id)
        .order_by(Report.created_at.desc())
        .all()
    )
    return [_to_out(r) for r in reports]


@router.get("/map", response_model=list[MapPin])
def map_pins(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    """
    Map markers for every incident that has a resolved location.
    Admins and public users both hit this endpoint; no reporter info or raw
    report text is ever included here regardless of role -- the frontend
    renders admin vs public popups with different levels of detail on top
    of this same reduced payload.
    """
    reports = db.query(Report).filter(Report.lat.isnot(None), Report.lng.isnot(None)).all()
    return [
        MapPin(
            id=r.id,
            lat=r.lat,
            lng=r.lng,
            severity=_effective_severity(r),
            incident_type=_effective_type(r),
            status=r.status,
            priority_override=r.priority_override,
            created_at=r.created_at,
        )
        for r in reports
    ]


@router.get("/{report_id}", response_model=ReportOut)
def get_report(
    report_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    report = db.query(Report).filter(Report.id == report_id).first()
    if not report:
        raise HTTPException(status_code=404, detail="Report not found")
    if current_user.role != "admin" and report.owner_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized to view this report")
    return _to_out(report)


@router.patch("/{report_id}/prioritize", response_model=ReportOut)
async def prioritize_report(
    report_id: str,
    payload: PrioritizeRequest,
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin),
):
    report = db.query(Report).filter(Report.id == report_id).first()
    if not report:
        raise HTTPException(status_code=404, detail="Report not found")

    report.priority_override = payload.priority_override
    report.prioritized_by = admin.username
    report.prioritized_note = payload.note or ""
    report.updated_at = now_iso()
    db.commit()
    db.refresh(report)

    await manager.broadcast(
        {
            "type": "report_update",
            "report_id": report.id,
            "status": report.status,
            "updated_at": report.updated_at,
        }
    )

    return _to_out(report)
