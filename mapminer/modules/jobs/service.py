import os
import sqlite3
from logging import getLogger

import chromadb

from modules.jobs.schemas import Job, JobSearchParams
from schemas.api import ApiResponse

logger = getLogger(__name__)


class JobService:
    def __init__(self) -> None:
        pass

    def __find_by_cosine_similarity(
        self, search: str, size: int = 500
    ) -> dict[str, float]:
        client = chromadb.PersistentClient(
            os.getenv("CHROMA_URL", "../database/chroma")
        )
        collection = client.get_collection(name="jobs")

        col = collection.query(
            query_texts=[search],
            n_results=size,
            include=["uris", "distances"],
        )

        uris = (col.get("ids") or [[]])[0]
        distances = (col.get("distances") or [[]])[0]

        scores = dict(zip(uris, distances))

        return scores

    def __find_by_full_text_search(
        self, cursor: sqlite3.Cursor, search: str
    ) -> dict[str, float]:
        cursor.execute(
            """
                SELECT
                    jp.url,
                    bm25(df.documents_fts, .5, 5., 2.5, 1.5) AS rank
                FROM
                    documents_fts df
                INNER JOIN job_postings jp
                    ON jp.url = df.url
                WHERE
                    df.documents_fts MATCH ?
                    AND jp.valid_through >= CURRENT_TIMESTAMP
                ORDER BY rank ASC
                LIMIT 500
            """,
            (" OR ".join(search.split()),),
        )

        scores: dict[str, float] = {
            row["url"]: row["rank"] for row in cursor.fetchall()
        }

        return scores

    async def get_jobs(self, request: JobSearchParams) -> ApiResponse[list[Job]]:
        conn = sqlite3.connect(os.getenv("SQLITE_URL", "../database/crawler.db"))
        try:
            conn.row_factory = sqlite3.Row
            cursor = conn.cursor()

            if request.search.strip():
                fts_scores = self.__find_by_full_text_search(
                    cursor=cursor, search=request.search
                )
                cosine_scores = self.__find_by_cosine_similarity(search=request.search)
                combined_scores = {
                    url: (fts_scores.get(url, 0) * 0.5)
                    + (cosine_scores.get(url, 0) * 0.3)
                    for url in fts_scores.keys() | cosine_scores.keys()
                }
                ranked_urls = sorted(
                    combined_scores, key=lambda url: combined_scores[url]
                )

                offset = (request.page - 1) * request.size
                ids = ranked_urls[offset : offset + request.size]

                placeholders = ",".join("?" * len(ids))

                cursor.execute(
                    f"SELECT * FROM job_postings WHERE url IN ({placeholders}) AND valid_through >= CURRENT_TIMESTAMP",
                    ids,
                )

                result = [Job.model_validate(dict(row)) for row in cursor.fetchall()]

            else:
                cursor.execute(
                    """
                        SELECT
                            *
                        FROM
                            job_postings jp
                        WHERE
                            valid_through >= CURRENT_TIMESTAMP
                        ORDER BY date_posted DESC
                        LIMIT ? OFFSET ?
                    """,
                    (
                        request.size,
                        (request.page - 1) * request.size,
                    ),
                )

                result = [Job.model_validate(dict(row)) for row in cursor.fetchall()]

            list = [
                Job(
                    id=job.id,
                    url=job.url,
                    title=job.title,
                    description=job.description,
                    company=job.company,
                    city=job.city,
                    region=job.region,
                    country=job.country,
                    job_location_type=job.job_location_type,
                    skills=job.skills,
                    qualifications=job.qualifications,
                    responsibilities=job.responsibilities,
                    employment_type=job.employment_type,
                    date_posted=job.date_posted,
                    valid_through=job.valid_through,
                    created_at=job.created_at,
                    updated_at=job.updated_at,
                )
                for job in result
            ]

            return ApiResponse(
                status=True, message="Successfully processed request", data=list
            )

        except Exception as e:
            logger.exception("Failed to process feed")
            return ApiResponse(status=False, message="Failed to get jobs", error=str(e))
        finally:
            conn.close()
