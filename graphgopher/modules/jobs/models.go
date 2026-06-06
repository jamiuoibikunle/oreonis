package jobs

type Job struct {
	ID               string `json:"id"`
	URL              string `json:"url"`
	Title            string `json:"title"`
	Description      string `json:"description"`
	Company          string `json:"company"`
	City             string `json:"city"`
	Region           string `json:"region"`
	Country          string `json:"country"`
	JobLocationType  string `json:"job_location_type"`
	Skills           string `json:"skills"`
	Qualifications   string `json:"qualifications"`
	Responsibilities string `json:"responsibilities"`
	EmploymentType   string `json:"employment_type"`
	DatePosted       string `json:"date_posted"`
	ValidThrough     string `json:"valid_through"`
	SalaryCurrency   string `json:"salary_currency"`
	SalaryMin        string `json:"salary_min"`
	SalaryMax        string `json:"salary_max"`
	SalaryPeriod     string `json:"salary_period"`
	CreatedAt        string `json:"created_at"`
	UpdatedAt        string `json:"updated_at"`
}

type SearchParams struct {
	Page   int    `query:"page,default:1"`
	Limit  int    `query:"limit,default:100"`
	Search string `query:"search"`
}
