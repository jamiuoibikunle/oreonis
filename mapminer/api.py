from fastapi import APIRouter

from modules.jobs.router import router as jobs_router

api_router = APIRouter(prefix="/v1")

api_router.include_router(jobs_router)
