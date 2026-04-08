from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel
from typing import Optional
from database import create_team, get_team_by_user, update_team
from auth import get_current_user_id

router = APIRouter(prefix="/teams", tags=["teams"])


class TeamBody(BaseModel):
    name: str
    sport: str
    level: str
    country: str
    num_athletes: int
    phone: Optional[str] = ""


@router.get("/me")
def get_team(user_id: int = Depends(get_current_user_id)):
    team = get_team_by_user(user_id)
    if not team:
        raise HTTPException(status_code=404, detail="No team found.")
    return team


@router.post("/me", status_code=201)
def create(body: TeamBody, user_id: int = Depends(get_current_user_id)):
    existing = get_team_by_user(user_id)
    if existing:
        raise HTTPException(status_code=409, detail="Team already exists. Use PUT to update.")
    team_id = create_team(user_id, body.name, body.sport, body.level,
                          body.country, body.num_athletes, body.phone)
    return get_team_by_user(user_id)


@router.put("/me")
def update(body: TeamBody, user_id: int = Depends(get_current_user_id)):
    team = get_team_by_user(user_id)
    if not team:
        raise HTTPException(status_code=404, detail="No team found.")
    update_team(team["id"], body.name, body.sport, body.level,
                body.country, body.num_athletes, body.phone)
    return get_team_by_user(user_id)
