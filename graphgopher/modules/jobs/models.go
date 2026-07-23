package jobs

type Job struct {
	ID               string  `json:"id"`
	URL              string  `json:"url"`
	Title            string  `json:"title"`
	Description      string  `json:"description"`
	Company          string  `json:"company"`
	City             string  `json:"city"`
	Region           string  `json:"region"`
	Country          string  `json:"country"`
	JobLocationType  string  `json:"job_location_type"`
	Skills           string  `json:"skills"`
	Qualifications   string  `json:"qualifications"`
	Responsibilities string  `json:"responsibilities"`
	EmploymentType   string  `json:"employment_type"`
	DatePosted       string  `json:"date_posted"`
	ValidThrough     string  `json:"valid_through"`
	SalaryCurrency   string  `json:"salary_currency"`
	SalaryMin        string  `json:"salary_min"`
	SalaryMax        string  `json:"salary_max"`
	SalaryPeriod     string  `json:"salary_period"`
	CreatedAt        string  `json:"created_at"`
	UpdatedAt        string  `json:"updated_at"`
	Score            float64 `json:"score"`
}

type SearchParams struct {
	Page   int    `query:"page,default:1"`
	Limit  int    `query:"limit,default:100"`
	Search string `query:"search"`
}

type FeedParams struct {
	Page   int    `query:"page,default:1"`
	Limit  int    `query:"limit,default:100"`
	Search string `query:"search" validate:"required"`
}

type RerankRequest struct {
	Query     string   `json:"query"`
	Documents []string `json:"documents"`
}

type RerankResponse struct {
	Model  string `json:"model"`
	Object string `json:"object"`
	Usage  struct {
		PromptTokens int `json:"prompt_tokens"`
		TotalTokens  int `json:"total_tokens"`
	} `json:"usage"`
	Results []struct {
		Index int     `json:"index"`
		Score float64 `json:"score"`
	} `json:"results"`
}
