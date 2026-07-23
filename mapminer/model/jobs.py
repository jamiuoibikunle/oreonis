from datetime import datetime
from typing import Generic, TypeVar

from pydantic import BaseModel, Field

T = TypeVar("T")


class ApiResponse(BaseModel, Generic[T]):
    status: bool
    message: str
    data: T | None = None
    error: str | None = None


class Job(BaseModel):
    id: int
    url: str
    title: str
    description: str
    company: str
    city: str
    region: str
    country: str
    job_location_type: str
    skills: str
    qualifications: str
    responsibilities: str
    employment_type: str
    date_posted: datetime
    valid_through: datetime
    created_at: datetime
    updated_at: datetime


class JobQuery(BaseModel):
    page: int = Field(default=1, ge=1)
    size: int = Field(default=10, ge=1, le=100)
    search: str | None = None


JobResponse = ApiResponse[list[Job]]
