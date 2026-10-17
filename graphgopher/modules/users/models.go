package users

import "time"

type CreateUserDTO struct {
	FirstName string `json:"first_name" validate:"required,min=2,max=20"`
	LastName  string `json:"last_name" validate:"required,min=2,max=20"`
	Email     string `json:"email" validate:"required,email"`
	Password  string `json:"password" validate:"required"`
}

type LoginUserDTO struct {
	Email    string `json:"email" validate:"required,email"`
	Password string `json:"password" validate:"required"`
}

type VerifyEmailDTO struct {
	Email string `json:"email" validate:"required,email"`
	Code  string `json:"code" validate:"required"`
}

type RequestOTPDTO struct {
	Email string `json:"email" validate:"required,email"`
}

type ResetPasswordDTO struct {
	Email       string `json:"email" validate:"required,email"`
	Code        string `json:"code" validate:"required,len=6"`
	NewPassword string `json:"newPassword" validate:"required"`
}

type UpdateAccountDTO struct {
	FirstName string `json:"first_name"`
	LastName  string `json:"last_name"`
}

type AddRoleDTO struct {
	Title            string     `json:"title" validate:"required"`
	Company          string     `json:"company" validate:"required"`
	Responsibilities string     `json:"responsibilities,omitempty"`
	StartedAt        *time.Time `json:"started_at" validate:"required"`
	EndedAt          *time.Time `json:"ended_at,omitempty"`
	Status           string     `json:"status,omitempty"`
}

type UpdateRoleDTO struct {
	Title            string    `json:"title"`
	Company          string    `json:"company"`
	Responsibilities string    `json:"responsibilities"`
	StartedAt        time.Time `json:"started_at"`
	EndedAt          time.Time `json:"ended_at"`
	Status           string    `json:"status"`
}

type GetAccountResponse struct {
	ID        int    `json:"id"`
	Email     string `json:"email"`
	FirstName string `json:"first_name"`
	LastName  string `json:"last_name"`
	Status    string `json:"status"`
}

type GetRoleResponse struct {
	ID               int        `json:"id"`
	Title            string     `json:"title"`
	Company          string     `json:"company"`
	Responsibilities string     `json:"responsibilities"`
	StartedAt        time.Time  `json:"started_at"`
	EndedAt          *time.Time `json:"ended_at"`
	Status           string     `json:"status"`
}

type EmbeddingResponse struct {
	Model  string `json:"model"`
	Object string `json:"object"`
	Data   []struct {
		Embedding []float64 `json:"embedding"`
	} `json:"data"`
}
