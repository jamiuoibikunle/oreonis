package jobs

import (
	"crawler/graphgopher/database"
	"log/slog"

	"github.com/gofiber/fiber/v3"
)

func SetupRoutes(app *fiber.App, db *database.Database) {
	api := app.Group("/api/jobs")

	api.Get("/:id", func(c fiber.Ctx) error {
		id := c.Params("id")

		query :=
			`
				SELECT
					url, title, description, company, city, region, country, job_location_type, skills, qualifications, responsibilities, employment_type, date_posted, valid_through, salary_currency, salary_min, salary_max, salary_period
				FROM job_postings
					WHERE id = $1
			`

		var job Job

		err := db.Get().QueryRow(query, id).Scan(&job.URL, &job.Title, &job.Description, &job.Company, &job.City, &job.Region, &job.Country, &job.JobLocationType, &job.Skills, &job.Qualifications, &job.Responsibilities, &job.EmploymentType, &job.DatePosted, &job.ValidThrough, &job.SalaryCurrency, &job.SalaryMin, &job.SalaryMax, &job.SalaryPeriod)
		if err != nil {
			slog.Error("Failed to query database", "error", err.Error())
			return c.JSON(fiber.Map{"status": false, "message": "Failed to fetch job details"})
		}

		return c.JSON(fiber.Map{"status": true, "message": "Successfully fetched job details", "data": job})
	})

	api.Get("/", func(c fiber.Ctx) error {
		var jobs = make([]Job, 0)
		var params SearchParams

		if err := c.Bind().Query(&params); err != nil {
			slog.Error("Failed to unmarshal query params", "error", err.Error())
			return c.JSON(fiber.Map{"status": false, "message": "Invalid query params", "error": err.Error()})
		}

		if len(params.Search) == 0 {
			query :=
				`
					SELECT jp.id, jp.url, jp.title, jp.description, jp.company, jp.city, jp.region, jp.country, jp.job_location_type, jp.skills, jp.qualifications, jp.responsibilities, jp.employment_type, jp.date_posted, jp.valid_through, jp.salary_currency, jp.salary_min, jp.salary_max, jp.salary_period, jp.created_at, jp.updated_at
					FROM job_postings jp
					ORDER BY jp.date_posted DESC
					LIMIT $1 OFFSET $2
				`

			result, err := db.Get().Query(query, params.Limit, (params.Page-1)*params.Limit)
			if err != nil {
				slog.Error("Failed to query database", "error", err.Error())
				return c.JSON(fiber.Map{"status": false, "message": "Failed to fetch latest jobs"})
			}
			defer result.Close()

			for result.Next() {
				var job Job
				err := result.Scan(&job.ID, &job.URL, &job.Title, &job.Description, &job.Company, &job.City, &job.Region, &job.Country, &job.JobLocationType, &job.Skills, &job.Qualifications, &job.Responsibilities, &job.EmploymentType, &job.DatePosted, &job.ValidThrough, &job.SalaryCurrency, &job.SalaryMin, &job.SalaryMax, &job.SalaryPeriod, &job.CreatedAt, &job.UpdatedAt)
				if err != nil {
					slog.Error("Failed to scan row", "error", err.Error())
					continue
				}
				jobs = append(jobs, job)
			}
		} else {
			query :=
				`
				SELECT
					jp.id, jp.url, jp.title, jp.description, jp.company, jp.city, jp.region, jp.country, jp.job_location_type, jp.skills, jp.qualifications, jp.responsibilities, jp.employment_type, jp.date_posted, jp.valid_through, jp.salary_currency, jp.salary_min, jp.salary_max, jp.salary_period, jp.created_at, jp.updated_at
				FROM
					(SELECT url, bm25(documents_fts, 0.5, 10.0, 5.0, 5.0, 2.5) FROM documents_fts WHERE documents_fts MATCH $3 ORDER BY rank) fts
					INNER JOIN job_postings jp ON jp.url = fts.url
				ORDER BY jp.date_posted DESC LIMIT $1 OFFSET $2
			`

			result, err := db.Get().Query(query, params.Limit, (params.Page-1)*params.Limit, params.Search)
			if err != nil {
				slog.Error("Failed to query database", "error", err.Error())
				return c.JSON(fiber.Map{"status": false, "message": "Failed to fetch latest jobs"})
			}
			defer result.Close()

			for result.Next() {
				var job Job
				err := result.Scan(&job.ID, &job.URL, &job.Title, &job.Description, &job.Company, &job.City, &job.Region, &job.Country, &job.JobLocationType, &job.Skills, &job.Qualifications, &job.Responsibilities, &job.EmploymentType, &job.DatePosted, &job.ValidThrough, &job.SalaryCurrency, &job.SalaryMin, &job.SalaryMax, &job.SalaryPeriod, &job.CreatedAt, &job.UpdatedAt)
				if err != nil {
					slog.Error("Failed to scan row", "error", err.Error())
					continue
				}
				jobs = append(jobs, job)
			}
		}

		return c.JSON(fiber.Map{"status": true, "message": "Successfully fetched latest jobs", "data": jobs, "total": 0})
	})
}
