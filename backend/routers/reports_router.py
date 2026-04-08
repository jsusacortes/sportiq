from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from database import get_team_by_user, get_team_reports, save_report
from auth import get_current_user_id

router = APIRouter(prefix="/reports", tags=["reports"])


class ReportBody(BaseModel):
    upload_id: int
    title: str
    summary: str


@router.get("")
def get(user_id: int = Depends(get_current_user_id)):
    team = get_team_by_user(user_id)
    if not team:
        raise HTTPException(status_code=404, detail="Team not found.")
    rows = get_team_reports(team["id"])
    return [
        {"id": r[0], "title": r[1], "summary": r[2], "created_at": r[3], "filename": r[4]}
        for r in rows
    ]


@router.post("", status_code=201)
def create(body: ReportBody, user_id: int = Depends(get_current_user_id)):
    team = get_team_by_user(user_id)
    if not team:
        raise HTTPException(status_code=404, detail="Team not found.")
    save_report(team["id"], body.upload_id, body.title, body.summary)
    return {"saved": True}
