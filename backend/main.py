from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from database import init_db
from routers import auth_router, teams_router, uploads_router, baselines_router, reports_router

app = FastAPI(title="SportIQ API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("startup")
def startup():
    init_db()

app.include_router(auth_router.router)
app.include_router(teams_router.router)
app.include_router(uploads_router.router)
app.include_router(baselines_router.router)
app.include_router(reports_router.router)

@app.get("/health")
def health():
    return {"status": "ok"}
