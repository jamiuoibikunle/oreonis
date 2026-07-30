from datetime import datetime

from pydantic import BaseModel, Field


class JobSearchParams(BaseModel):
    page: int = Field(default=1, ge=1)
    size: int = Field(default=10, ge=1, le=100)
    search: str = Field(default="", description="Search term")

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
