package jobs

import (
	"context"
	"crawler/graphgopher/database"
	"crawler/graphgopher/model"
	"crawler/graphgopher/protos"
	"crawler/graphgopher/utils"
	"fmt"
	"log"
	"log/slog"
	"net/http"
	"os"
	"regexp"
	"strings"

	chroma "github.com/amikos-tech/chroma-go/pkg/api/v2"
	"github.com/amikos-tech/chroma-go/pkg/embeddings"
	"github.com/amikos-tech/chroma-go/pkg/embeddings/openai"
	"github.com/amikos-tech/chroma-go/pkg/embeddings/ort"
	"github.com/gofiber/fiber/v3"
	"github.com/jackc/pgx/v5/pgxpool"
	"google.golang.org/grpc"
	"google.golang.org/grpc/credentials/insecure"
)

// Base			godoc
// @Tags		Jobs
// @Summary		Fetch job by id
// @Produce 	json
// @Param 		id	path	int	true	"Job ID"
// @Success		200 {object}	model.APIResponse[Job]
// @Failure 	400 {object}	model.APIResponseFailed
// @Router		/api/v1/jobs/{id} [get]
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

	return c.JSON(model.APIResponse[any]{Status: true, Message: "Successfully fetched job details", Data: job})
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

	roles := make([]string, 0)

	for rows.Next() {
		var title string
		if err := rows.Scan(&title); err != nil {
			continue
		}

		roles = append(roles, fmt.Sprintf("%s", title))
	}

	return roles, nil
}

func buildJobsQuery(interests []string, params SearchParams) (string, []any) {
	limit := params.Limit
	offset := (params.Page - 1) * params.Limit

	if len(interests) == 0 {
		return jobsQueryWithoutMatch, []any{limit, offset}
	}

	duplicates := make(map[string]int)
	quoted := make([]string, 0)

	for _, interest := range interests {
		if _, ok := duplicates[interest]; ok {
			continue
		}

		quoted = append(quoted, fmt.Sprintf(`"%s"`, interest))
		duplicates[interest] = 0
	}

	return jobsQueryWithMatch, []any{
		strings.Join(quoted, " OR "), limit, offset,
	}
}

// Base			godoc
// @Tags		Jobs
// @Summary		Fetch all jobs
// @Produce 	json
// @Param 		page	query	int	true	"Page to fetch"	default(1) minimum(1)
// @Param 		limit	query	int	true	"Jobs size" default(10) minimum(1)
// @Param 		search	query	int	false	"Search query"
// @Success		200 {object}	model.APIResponse[[]Job]
// @Failure 	400 {object}	model.APIResponseFailed
// @Router		/api/v1/jobs [get]
func getJobs(c fiber.Ctx, db *database.Database, pool *pgxpool.Pool) error {
	var params SearchParams
	if err := c.Bind().Query(&params); err != nil {
		slog.Error("Failed to bind query params", "error", err.Error())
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

func findByCosineSimilarity(search string) map[string]float64 {
	var result map[string]float64

	chromaUrl := os.Getenv("CHROMA_DATABASE_URL")
	if chromaUrl == "" {
		chromaUrl = "/database/chroma"
	}

	client, err := chroma.NewPersistentClient(chroma.WithPersistentPath(chromaUrl))
	if err != nil {
		slog.Error("Failed to create client", "error", err.Error())
		return result
	}

	embeddingURL := os.Getenv("EMBEDDING_URL")
	if embeddingURL == "" {
		embeddingURL = "http://embedding:8081"
	}

	ef, err := openai.NewOpenAIEmbeddingFunction("dummy", openai.WithBaseURL(embeddingURL+"/v1"), openai.WithInsecure())
	if err != nil {
		slog.Error("Failed to create embedding function", "error", err.Error())
		return result
	}

	collection, err := client.GetOrCreateCollection(context.TODO(), "jobs", chroma.WithHNSWSpaceCreate(embeddings.COSINE), chroma.WithEmbeddingFunctionCreate(ef))
	if err != nil {
		slog.Error("Failed to create collection", "error", err.Error())
		return result
	}

	p, err := collection.Query(context.TODO(), chroma.WithQueryTexts(search), chroma.WithNResults(500))
	if err != nil {
		slog.Error("Failed to query collection", "error", err.Error())
		return result
	}

	log.Println("We're here buddy - ", p)

	return result
}

// Base			godoc
// @Tags		Jobs
// @Summary		Get all jobs, v1
// @Produce 	json
// @Param 		page	query	int	true	"Page to fetch"	default(1) minimum(1)
// @Param 		limit	query	int	true	"Jobs size" default(10) minimum(1)
// @Param 		search	query	int	false	"Search query"
// @Success		200 {object}	model.APIResponse[[]Job]
// @Failure 	400 {object}	model.APIResponseFailed
// @Router		/api/v1/jobs/feed [get]
func getFeed(c fiber.Ctx, db *database.Database, pool *pgxpool.Pool) error {
	var params SearchParams
	if err := c.Bind().Query(&params); err != nil {
		slog.Error("Failed to bind query params", "error", err.Error())
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"status": false, "message": "Invalid query params", "error": err.Error()})
	}

	_ = findByCosineSimilarity(params.Search)

	mapminerGrpcUrl := os.Getenv("MAPMINER_GRPC_URL")
	if mapminerGrpcUrl == "" {
		mapminerGrpcUrl = "localhost:50051"
	}

	conn, err := grpc.NewClient(mapminerGrpcUrl, grpc.WithTransportCredentials(insecure.NewCredentials()))
	if err != nil {
		slog.Error("Failed to get gRPC", "error", err.Error())
		return c.Status(http.StatusBadRequest).JSON(fiber.Map{"status": false, "message": "Failed to get gRPC", "error": err.Error()})
	}

	client := protos.NewJobServiceClient(conn)

	res, err := client.SearchJobs(c.Context(), &protos.SearchJobsRequest{
		Page:   int64(params.Page),
		Size:   int64(params.Limit),
		Search: &params.Search,
	})
	if err != nil {
		slog.Error("Failed to perform search", "error", err.Error())
		return c.Status(http.StatusBadRequest).JSON(fiber.Map{"status": false, "message": "Failed to perform search", "error": err.Error()})
	}

	return c.JSON(fiber.Map{"status": true, "message": "Successfully fetched jobs", "data": res.Jobs})
}

func getSimilarJobTitles(input []string) ([]string, error) {
	client, err := chroma.NewPersistentClient(chroma.WithPersistentPath("../database/chroma"))
	if err != nil {
		slog.Error("Failed to create client", "error", err.Error())
		return nil, err
	}

	ef, closeEf, err := ort.NewDefaultEmbeddingFunction()
	if err != nil {
		slog.Error("Failed to create embedding function", "error", err.Error())
		return nil, err
	}
	defer closeEf()

	collection, err := client.GetCollection(context.TODO(), "jobs", chroma.WithEmbeddingFunctionGet(ef))
	if err != nil {
		slog.Error("Failed to get collection", "error", err.Error())
		return nil, err
	}

	qr, err := collection.Query(context.TODO(), chroma.WithQueryTexts(input...), chroma.WithNResults(5))
	if err != nil {
		slog.Error("Failed to query collection", "error", err.Error())
		return nil, err
	}

	groups := qr.GetIDGroups()
	var results []string

	for _, group := range groups {
		for _, i := range group {
			regex := regexp.MustCompile(`\(.*?\)|&`)
			extracted := regex.ReplaceAllString(string(i), "")
			results = append(results, extracted)
		}
	}

	return results, nil
}
