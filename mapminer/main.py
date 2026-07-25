import logging
import os
import sqlite3
from concurrent import futures

import chromadb
import grpc
from dotenv import load_dotenv
from grpc_reflection.v1alpha import reflection

from model.jobs import Job
from protos import jobs_pb2, jobs_pb2_grpc

logging.basicConfig(
    level=logging.INFO, format="%(asctime)s [%(levelname)s] %(name)s: %(message)s"
)

logger = logging.getLogger(__name__)

load_dotenv()


class JobService(jobs_pb2_grpc.JobServiceServicer):
    def find_by_cosine_similarity(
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

    def find_by_full_text_search(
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

    def SearchJobs(self, request, context):
        conn = sqlite3.connect(os.getenv("SQLITE_URL", "../database/crawler.db"))
        try:
            conn.row_factory = sqlite3.Row
            cursor = conn.cursor()

            if request.search.strip():
                fts_scores = self.find_by_full_text_search(
                    cursor=cursor, search=request.search
                )
                cosine_scores = self.find_by_cosine_similarity(search=request.search)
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
                    f"SELECT * FROM job_postings WHERE url IN ({placeholders}) AND valid_through >= CURRENT_TIMESTAMP", ids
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
                    """
                )

                result = [Job.model_validate(dict(row)) for row in cursor.fetchall()]

            return jobs_pb2.SearchJobsResponse(
                jobs=[
                    jobs_pb2.JobResponse(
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
                        date_posted=job.date_posted.isoformat(),
                        valid_through=job.valid_through.isoformat(),
                        created_at=job.created_at.isoformat(),
                        updated_at=job.updated_at.isoformat(),
                    )
                    for job in result
                ]
            )
        except Exception:
            logger.exception("Failed to process feed")
            return jobs_pb2.SearchJobsResponse(jobs=[jobs_pb2.JobResponse()])
        finally:
            conn.close()

    def GetJobs(self, request, context):
        conn = sqlite3.connect(os.getenv("SQLITE_URL", "../database/crawler.db"))
        try:
            conn.row_factory = sqlite3.Row
            cursor = conn.cursor()

            if request.search.strip():
                fts_scores = self.find_by_full_text_search(
                    cursor=cursor, search=request.search
                )
                cosine_scores = self.find_by_cosine_similarity(search=request.search)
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
                    f"SELECT * FROM job_postings WHERE url IN ({placeholders}) AND valid_through >= CURRENT_TIMESTAMP", ids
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
                    """
                )

                result = [Job.model_validate(dict(row)) for row in cursor.fetchall()]

            list = [
                jobs_pb2.JobResponse(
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
                    date_posted=job.date_posted.isoformat(),
                    valid_through=job.valid_through.isoformat(),
                    created_at=job.created_at.isoformat(),
                    updated_at=job.updated_at.isoformat(),
                )
                for job in result
            ]

            return jobs_pb2.GetJobsResponse(jobs=list)

        except Exception:
            logger.exception("Failed to process feed")
            return jobs_pb2.GetJobsResponse(jobs=[])
        finally:
            conn.close()


def serve():
    server = grpc.server(futures.ThreadPoolExecutor(max_workers=3))
    jobs_pb2_grpc.add_JobServiceServicer_to_server(JobService(), server)

    SERVICE_NAMES = (
        jobs_pb2.DESCRIPTOR.services_by_name["JobService"].full_name,
        reflection.SERVICE_NAME,
    )
    reflection.enable_server_reflection(SERVICE_NAMES, server)

    server.add_insecure_port("[::]:50051")
    server.start()
    print("gRPC running on port 50051")
    try:
        server.wait_for_termination()
    except KeyboardInterrupt:
        server.stop(grace=5)


if __name__ == "__main__":
    serve()
