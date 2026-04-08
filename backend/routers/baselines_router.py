from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from typing import Dict
from database import get_team_by_user, get_baselines, save_baselines
from auth import get_current_user_id

router = APIRouter(prefix="/baselines", tags=["baselines"])


class BaselinesBody(BaseModel):
    baselines: Dict[str, Dict[str, float]]


@router.get("")
def get(user_id: int = Depends(get_current_user_id)):
    team = get_team_by_user(user_id)
    if not team:
        raise HTTPException(status_code=404, detail="Team not found.")
    return get_baselines(team["id"])


@router.post("")
def save(body: BaselinesBody, user_id: int = Depends(get_current_user_id)):
    team = get_team_by_user(user_id)
    if not team:
        raise HTTPException(status_code=404, detail="Team not found.")
    save_baselines(team["id"], body.baselines)
    return {"saved": True, "player_count": len(body.baselines)}
