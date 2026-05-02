package main

import (
	"context"
	"crawler/graphgopher/database"
	"crypto/md5"
	_ "embed"
	"fmt"
	"io"
	"log"
	"net/http"

	"time"

	"encoding/json"
	"log/slog"
	"strings"

	"github.com/PuerkitoBio/goquery"
	"github.com/gofiber/fiber/v3"
	"github.com/gofiber/fiber/v3/middleware/limiter"
	_ "github.com/joho/godotenv/autoload"
	_ "github.com/mattn/go-sqlite3"
)

type Address struct {
	AddressCountry string `json:"addressCountry"`
	AddressRegion  string `json:"addressRegion"`
}

type JobLocation struct {
	ID      string  `json:"@id"`
	Address Address `json:"address"`
}

type ApplicantLocationRequirement struct {
	Type string `json:"@type"`
	Name string `json:"name"`
}

type HiringOrganiztion struct {
	ID     string `json:"@id"`
	Type   string `json:"type"`
	Name   string `json:"name"`
	SameAs string `json:"sameAs"`
}

type ExperienceRequirement struct {
	Type               string `json:"@type"`
	MonthsOfExperience int    `json:"monthsOfExperience"`
}

type JobPosting struct {
	Graph                         string                         `json:"@graph"`
	Type                          string                         `json:"@type"`
	ID                            string                         `json:"@id"`
	Title                         string                         `json:"title"`
	Description                   string                         `json:"description"`
	DatePosted                    string                         `json:"datePosted"`
	ValidThrough                  string                         `json:"validThrough"`
	Industry                      string                         `json:"industry"`
	OccupationalCategory          string                         `json:"occupationalCategory"`
	EmploymentType                string                         `json:"employmentType"`
	HiringOrganization            HiringOrganiztion              `json:"hiringOrganization"`
	JobImmediateStart             bool                           `json:"jobImmediateStart"`
	JobLocationType               string                         `json:"jobLocationType"`
	JobLocation                   JobLocation                    `json:"jobLocation"`
	WorkHours                     string                         `json:"workHours"`
	Skills                        []string                       `json:"skills"`
	DirectApply                   bool                           `json:"directApply"`
	ApplicantLocationRequirements []ApplicantLocationRequirement `json:"applicantLocationRequirements"`
	ExperienceRequirements        ExperienceRequirement          `json:"experienceRequirements"`
	Qualifications                string                         `json:"qualifications"`
}

type PostalAddress struct {
	Type            string `json:"@type"`
	StreetAddress   string `json:"streetAddress"`
	AddressLocality string `json:"addressLocality"`
	AddressRegion   string `json:"addressRegion"`
	AddressCountry  string `json:"addressCountry"`
}

type ContactPoint struct {
	Type        string `json:"@type"`
	Telephone   string `json:"telephone"`
	Email       string `json:"email"`
	ContactType string `json:"contactType"`
}

type SchemaRef struct {
	ID string `json:"@id"`
}

type Organization struct {
	Type               string         `json:"@type"`
	ID                 string         `json:"@id"`
	Name               string         `json:"name"`
	URL                string         `json:"url"`
	Logo               string         `json:"logo"`
	Description        string         `json:"description"`
	AlternateName      string         `json:"alternateName"`
	Address            PostalAddress  `json:"address"`
	Email              string         `json:"email"`
	LegalName          string         `json:"legalName"`
	Telephone          string         `json:"telephone"`
	Founder            []SchemaRef    `json:"founder"`
	Employee           []SchemaRef    `json:"employee"`
	ParentOrganization SchemaRef      `json:"parentOrganization"`
	ContactPoint       []ContactPoint `json:"contactPoint"`
	SameAs             []string       `json:"sameAs"`
}

type SitemapLoc struct {
	Value string `xml:"loc"`
}

type Sitemap struct {
	URLs []SitemapLoc `xml:"url"`
}

type Job struct {
	ID           string `json:"id"`
	URL          string `json:"url"`
	Title        string `json:"title"`
	Description  string `json:"description"`
	DatePosted   string `json:"datePosted"`
	ValidThrough string `json:"validThrough"`
}

func extractDomain(url string) string {
	domain := strings.Replace(url, "https://", "", 1)
	domain = strings.Replace(domain, "www.", "", 1)
	domain = strings.Split(domain, "/")[0]

	return domain
}

func extractSchema(db *database.Database, value any, url string) {
	switch v := value.(type) {
	case []any:
		for _, item := range v {
			extractSchema(db, item, url)
		}
	case map[string]any:
		if _, ok := v["@graph"]; ok {
			extractSchema(db, v["@graph"], url)
			return
		}

		if _, ok := v["@type"]; ok {
			b, err := json.Marshal(v)
			if err != nil {
				slog.Error("Failed to marshall schema object", "error", err.Error())
				return
			}

			switch v["@type"] {
			case "Organization":
				var organization Organization
				if err := json.Unmarshal(b, &organization); err != nil {
					slog.Error("Failed to unmarshal schema object", "error", err.Error())
					return
				}

				id := fmt.Sprintf("%X", md5.Sum([]byte(organization.ID)))

				db.Get().Exec("INSERT OR IGNORE INTO organizations (id, schema_id, name, legal_name, url, logo, description, alternate_name, email, telephone, parent_organization) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
					id, organization.ID, organization.Name, organization.LegalName, organization.URL, organization.Logo, organization.Description, organization.AlternateName, organization.Email, organization.Telephone, organization.ParentOrganization.ID,
				)
			case "JobPosting":
				var posting JobPosting
				if err := json.Unmarshal(b, &posting); err != nil {
					slog.Error("Failed to unmarshal schema object", "error", err.Error())
					return
				}

				id := fmt.Sprintf("%X", md5.Sum([]byte(url)))

				if _, err := db.Get().Exec("INSERT OR IGNORE INTO job_postings (id, schema_id, title, job_immediate_start, description, date_posted, valid_through, direct_apply, industry, occupational_category, employment_type, qualifications, months_of_experience, hiring_organization_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
					id, url, posting.Title, posting.JobImmediateStart, posting.Description, posting.DatePosted, posting.ValidThrough, posting.DirectApply, posting.Industry, posting.OccupationalCategory, posting.EmploymentType, posting.Qualifications, posting.ExperienceRequirements.MonthsOfExperience, posting.HiringOrganization.ID,
				); err != nil {
					slog.Error("Failed to insert job posting", "error", err.Error())
				}
			}
		}
	default:
		slog.Error("Unexpected type", "type", fmt.Sprintf("%T", v))
	}
}

func processUrl(db *database.Database, url string) {
	slog.Info("Worker running", "url", url)

	ctx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()

	req, err := http.NewRequestWithContext(ctx, "GET", url, nil)
	if err != nil {
		slog.Error("Failed to create request", "error", err.Error())
		return
	}

	response, err := http.DefaultClient.Do(req)
	if err != nil {
		slog.Error("Failed to get url", "url", url, "error", err.Error())
		return
	}
	defer response.Body.Close()

	body, err := io.ReadAll(response.Body)
	if err != nil {
		slog.Error("Failed to read response", "error", err.Error())
	}

	doc, err := goquery.NewDocumentFromReader(strings.NewReader(string(body)))
	if err != nil {
		slog.Error("Failed to parse document", "url", url, "error", err.Error())
		return
	}

	doc.Find(`script[type="application/ld+json"]`).Each(func(_ int, s *goquery.Selection) {
		raw := strings.TrimSpace(s.Text())
		if raw == "" {
			return
		}

		var v json.RawMessage
		if err := json.Unmarshal([]byte(raw), &v); err != nil {
			slog.Error("Failed to unmarshal JSON", "error", err.Error())
			return
		}

		var value any

		err := json.Unmarshal(v, &value)
		if err != nil {
			slog.Error("Failed to unmarshal JSON", "error", err.Error())
			return
		}

		extractSchema(db, value, url)
	})

	id := fmt.Sprintf("%X", md5.Sum([]byte(url)))
	db.Get().Exec("UPDATE discovered_urls SET status = 'processed' WHERE id = ?", id)
}

func Run(db *database.Database) {
	for {
		result, err := db.Get().Query("SELECT DISTINCT domain, url FROM discovered_urls WHERE status = 'discovered' GROUP BY domain ORDER BY last_modified DESC")
		if err != nil {
			slog.Error("Failed to query database", "error", err.Error())
			return
		}

		for result.Next() {
			var domain string
			var url string

			err := result.Scan(&domain, &url)
			if err != nil {
				slog.Error("Failed to scan row", "error", err.Error())
				return
			}

			go processUrl(db, url)
		}

		result.Close()

		time.Sleep(time.Second * 5)
	}
}

func getJobs(db *database.Database) []Job {
	var jobs []Job

	result, err := db.Get().Query("SELECT id, schema_id, title, description, date_posted, valid_through FROM job_postings ORDER BY date_posted DESC LIMIT 100")
	if err != nil {
		slog.Error("Failed to query database", "error", err.Error())
		return jobs
	}
	defer result.Close()

	for result.Next() {
		var job Job
		err := result.Scan(&job.ID, &job.URL, &job.Title, &job.Description, &job.DatePosted, &job.ValidThrough)
		if err != nil {
			slog.Error("Failed to scan row", "error", err.Error())
			return jobs
		}
		jobs = append(jobs, job)
	}

	return jobs
}

func Rest(db *database.Database) {
	app := fiber.New()

	app.Use(limiter.New(limiter.ConfigDefault))

	app.Get("/", func(c fiber.Ctx) error {
		return c.JSON(fiber.Map{"status": true, "message": "Welcome to graphgropher API"})
	})

	app.Get("/health", func(c fiber.Ctx) error {
		return c.JSON(fiber.Map{"status": true, "message": "OK"})
	})

	app.Get("/api/jobs", func(c fiber.Ctx) error {
		jobs := getJobs(db)

		return c.JSON(fiber.Map{"status": true, "message": "Successfully fetched latest jobs", "data": jobs})
	})

	log.Fatal(app.Listen(":8082"))
}

func main() {
	slog.Info("Starting graphgropher")

	db, err := database.New("../database/crawler.db")
	if err != nil {
		slog.Error("Failed to open database", "error", err.Error())
		return
	}
	defer db.Close()

	db.Get().Exec("PRAGMA journal_mode=WAL")
	db.Get().Exec("PRAGMA busy_timeout=5000")

	if err := database.Migrate(db); err != nil {
		slog.Error("Failed to migrate database", "error", err.Error())
		return
	}

	go Run(db)
	go Rest(db)

	select {}
}
