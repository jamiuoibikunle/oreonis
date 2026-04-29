package main

import (
	"crawler/graphgopher/database"
	"crypto/md5"
	"database/sql"
	_ "embed"
	"fmt"
	"time"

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

func extractDomain(url string) string {
	domain := strings.Replace(url, "https://", "", 1)
	domain = strings.Replace(domain, "www.", "", 1)
	domain = strings.Split(domain, "/")[0]

	return domain
}

func extractSchema(transaction *sql.Tx, value any, postings *[]JobPosting) {
	switch v := value.(type) {
	case []any:
		for _, item := range v {
			extractSchema(transaction, item, postings)
		}
	case map[string]any:
		if _, ok := v["@graph"]; ok {
			extractSchema(transaction, v["@graph"], postings)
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

				transaction.Exec("INSERT OR IGNORE INTO organizations (id, schema_id, name, legal_name, url, logo, description, alternate_name, email, telephone, parent_organization) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
					id, organization.ID, organization.Name, organization.LegalName, organization.URL, organization.Logo, organization.Description, organization.AlternateName, organization.Email, organization.Telephone, organization.ParentOrganization.ID,
				)
			case "JobPosting":
				var posting JobPosting
				if err := json.Unmarshal(b, &posting); err != nil {
					slog.Error("Failed to unmarshal schema object", "error", err.Error())
					return
				}

				id := fmt.Sprintf("%X", md5.Sum([]byte(posting.ID)))

				transaction.Exec("INSERT OR IGNORE INTO job_postings (id, schema_id, title, job_immediate_start, description, date_posted, valid_through, direct_apply, industry, occupational_category, employment_type, qualifications, months_of_experience, hiring_organization_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
					id, posting.ID, posting.Title, posting.JobImmediateStart, posting.Description, posting.DatePosted, posting.ValidThrough, posting.DirectApply, posting.Industry, posting.OccupationalCategory, posting.EmploymentType, posting.Qualifications, posting.ExperienceRequirements.MonthsOfExperience, posting.HiringOrganization.ID,
				)
			}
		}
	default:
		slog.Error("Unexpected type", "type", fmt.Sprintf("%T", v))
	}
}

func processUrl(db *database.Database, url string) {
	var postings []JobPosting

	res, err := http.Get(url)
	if err != nil {
		slog.Error("Failed to get url", "url", url, "error", err.Error())
		return
	}

	defer res.Body.Close()

	transaction, err := db.Get().Begin()
	if err != nil {
		slog.Error("Failed to begin transaction", "error", err.Error())
		return
	}
	defer transaction.Rollback()

	if res.StatusCode != http.StatusOK {
		slog.Error("Non-OK status code", "url", url, "status", res.StatusCode)

		id := fmt.Sprintf("%X", md5.Sum([]byte(url)))
		transaction.Exec("UPDATE discovered_urls SET status = 'processed' WHERE id = ?", id)

		return
	}

	doc, err := goquery.NewDocumentFromReader(res.Body)
	if err != nil {
		slog.Error("Failed to parse document", "url", url, "error", err.Error())
		return
	}

	doc.Find("a[href]").Each(func(_ int, s *goquery.Selection) {
		href, exists := s.Attr("href")
		if !exists || href == "" || href == "#" {
			return
		}

		url_domain := extractDomain(url)
		domain := extractDomain(href)

		if domain != url_domain {
			return
		}

		id := fmt.Sprintf("%X", md5.Sum([]byte(href)))

		transaction.Exec("INSERT OR IGNORE INTO discovered_urls (id, url, status, domain, source) VALUES (?, ?, ?, ?, ?)", id, href, "discovered", domain, url)
	})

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

		extractSchema(transaction, value, &postings)
	})

	id := fmt.Sprintf("%X", md5.Sum([]byte(url)))
	transaction.Exec("UPDATE discovered_urls SET status = 'processed' WHERE id = ?", id)

	transaction.Commit()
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

	ticker := time.NewTicker(time.Second * 5)
	for range ticker.C {
		// result, err := db.Get().Query("SELECT DISTINCT domain, url FROM discovered_urls WHERE status = 'discovered' GROUP BY domain ORDER BY last_modified DESC")
		result, err := db.Get().Query("SELECT domain, url FROM discovered_urls WHERE status = 'discovered' AND domain = 'micro1.ai' ORDER BY last_modified DESC LIMIT 100")
		if err != nil {
			slog.Error("Failed to query database", "error", err.Error())
			return
		}
		defer result.Close()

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
	}
}
