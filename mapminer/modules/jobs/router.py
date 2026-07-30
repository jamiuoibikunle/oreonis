from typing import Annotated

from fastapi import APIRouter, Depends

from modules.jobs.schemas import Job, JobSearchParams
from modules.jobs.service import JobService
from schemas.api import ApiResponse

router = APIRouter(prefix="/jobs", tags=["Jobs"])


@router.get("/feed", response_model=ApiResponse[list[Job]])
async def get_jobs(
    params: Annotated[JobSearchParams, Depends()],
    service: Annotated[JobService, Depends()],
):
    return await service.get_jobs(params)
