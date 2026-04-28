package main

import (
	"crawler/graphgopher/database"
	_ "embed"
	"fmt"
	"log"

	"encoding/json"
	"log/slog"
	"net/http"
	"strings"

	"github.com/PuerkitoBio/goquery"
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
	JobLocationType               string                         `json:"jobLocationType"`
	JobLocation                   JobLocation                    `json:"jobLocation"`
	WorkHours                     string                         `json:"workHours"`
	Skills                        []string                       `json:"skills"`
	DirectApply                   bool                           `json:"directApply"`
	ApplicantLocationRequirements []ApplicantLocationRequirement `json:"applicantLocationRequirements"`
	ExperienceRequirements        ExperienceRequirement          `json:"experienceRequirements"`
	Qualifications                string                         `json:"qualifications"`
}

func extractSchema(value any, postings *[]JobPosting) {
	_ = postings

	log.Print(value)

	switch v := value.(type) {
	case []any:
		for _, item := range v {
			extractSchema(item, postings)
		}
	case map[string]any:
		if _, ok := v["@graph"]; ok {
			extractSchema(v["@graph"], postings)
		}

		if _, ok := v["@type"]; ok {
			var posting JobPosting

			b, err := json.Marshal(v)
			if err != nil {
				slog.Error("Failed to marshall schema object", "error", err.Error())
				return
			}

			if err := json.Unmarshal(b, &posting); err != nil {
				slog.Error("Failed to unmarshal schema object", "error", err.Error())
				return
			}

			if posting.Type != "JobPosting" {
				return
			}

			*postings = append(*postings, posting)
		}
	default:
		slog.Error("Unexpected type", "type", fmt.Sprintf("%T", v))
	}
}

func processUrl(url string) {
	var postings []JobPosting

	res, err := http.Get(url)
	if err != nil {
		slog.Error("Failed to get url", "url", url, "error", err.Error())
		return
	}

	defer res.Body.Close()

	if res.StatusCode != http.StatusOK {
		slog.Error("Non-OK status code", "url", url, "status", res.StatusCode)
		return
	}

	doc, err := goquery.NewDocumentFromReader(res.Body)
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

		extractSchema(value, &postings)
	})

	for _, posting := range postings {
		slog.Info("Job posting", "title", posting.Title, "datePosted", posting.DatePosted, "validThrough", posting.ValidThrough, "companyID", posting.HiringOrganization.ID, "link", url)
	}
}

func main() {
	slog.Info("Starting graphgropher")

	db, err := database.New("../database/crawler.db")
	if err != nil {
		slog.Error("Failed to open database", "error", err.Error())
		return
	}
	defer db.Close()

	if err := database.Migrate(db); err != nil {
		slog.Error("Failed to migrate database", "error", err.Error())
		return
	}

	result, err := db.Get().Query("SELECT url FROM discovered_urls WHERE status = 'discovered' AND url = 'https://www.micro1.ai/experts/opportunities' ORDER BY last_modified DESC LIMIT 1000")
	if err != nil {
		slog.Error("Failed to query database", "error", err.Error())
		return
	}
	defer result.Close()

	for result.Next() {
		var url string

		err := result.Scan(&url)
		if err != nil {
			slog.Error("Failed to scan row", "error", err.Error())
			return
		}

		go processUrl(url)
	}

	select {}
}
