package jobs

import (
	"crawler/graphgopher/database"
	"crawler/graphgopher/utils"
	"fmt"
	"log/slog"
	"strings"

	"github.com/gofiber/fiber/v3"
	"github.com/jackc/pgx/v5/pgxpool"
)

func getJob(c fiber.Ctx, db *database.Database) error {
	id := c.Params("id")

	query :=
		`
			SELECT
				url, title, description, company, city, region, country, job_location_type, skills, qualifications, responsibilities, employment_type, date_posted, valid_through
			FROM job_postings
				WHERE id = $1
		`

	var job Job

	err := db.Get().QueryRow(query, id).Scan(&job.URL, &job.Title, &job.Description, &job.Company, &job.City, &job.Region, &job.Country, &job.JobLocationType, &job.Skills, &job.Qualifications, &job.Responsibilities, &job.EmploymentType, &job.DatePosted, &job.ValidThrough)
	if err != nil {
		slog.Error("Failed to query database", "error", err.Error())
		return c.JSON(fiber.Map{"status": false, "message": "Failed to fetch job details"})
	}

	return c.JSON(fiber.Map{"status": true, "message": "Successfully fetched job details", "data": job})
}

func getUserInterests(c fiber.Ctx, pool *pgxpool.Pool) ([]string, error) {
	claims, ok := c.Locals("claims").(*utils.AccessClaims)
	if !ok || claims == nil {
		return nil, nil
	}

	rows, err := pool.Query(c.Context(), "SELECT title FROM roles WHERE user_id = $1", claims.UserID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	interests := make([]string, 0)

	for rows.Next() {
		var title string
		if err := rows.Scan(&title); err != nil {
			continue
		}

		interests = append(interests, fmt.Sprintf("(%s)", title))
	}

	return interests, rows.Err()
}

func buildJobsQuery(interests []string, params SearchParams) (string, []any) {
	limit := params.Limit
	offset := (params.Page - 1) * params.Limit

	if len(interests) == 0 {
		return jobsQueryWithoutMatch, []any{limit, offset}
	}

	return jobsQueryWithMatch, []any{
		strings.Join(interests, " OR "), limit, offset,
	}
}

func getJobs(c fiber.Ctx, db *database.Database, pool *pgxpool.Pool) error {
	var params SearchParams
	if err := c.Bind().Query(&params); err != nil {
		slog.Error("Failed to unmarshal query params", "error", err.Error())
		return c.JSON(fiber.Map{"status": false, "message": "Invalid query params", "error": err.Error()})
	}

	interests := make([]string, 0)
	if params.Search == "" {
		interests, _ = getUserInterests(c, pool)
	} else {
		interests = append(interests, params.Search)
	}

	query, args := buildJobsQuery(interests, params)

	rows, err := db.Get().Query(query, args...)
	if err != nil {
		slog.Error("Failed to fetch jobs", "error", err.Error())
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"status": false, "message": "Failed to fetch jobs"})
	}
	defer rows.Close()

	var jobs = make([]Job, 0)

	for rows.Next() {
		var job Job
		err := rows.Scan(&job.ID, &job.URL, &job.Title, &job.Description, &job.Company, &job.City, &job.Region, &job.Country, &job.JobLocationType, &job.Skills, &job.Qualifications, &job.Responsibilities, &job.EmploymentType, &job.DatePosted, &job.ValidThrough, &job.CreatedAt, &job.UpdatedAt)
		if err != nil {
			slog.Error("Failed to scan row", "error", err.Error())
			continue
		}

		jobs = append(jobs, job)

	}

	return c.JSON(fiber.Map{"status": true, "message": "Successfully fetched jobs", "data": jobs})
}
