from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .config import CORS_ORIGINS
from .db import Base, engine
from .routers import applications, auth

Base.metadata.create_all(bind=engine)

app = FastAPI(title="JobTrack API", version="1.0.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_methods=["*"],
    allow_headers=["*"],
)
app.include_router(auth.router)
app.include_router(applications.router)


@app.get("/api/health")
def health():
    return {"status": "ok"}
