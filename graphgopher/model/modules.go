package model

type APIResponse[T any] struct {
	Status  bool   `json:"status" example:"true"`
	Message string `json:"message,omitempty" example:"Successfully processed request"`
	Data    T      `json:"data,omitempty"`
}

type APIResponseFailed struct {
	Status  bool   `json:"status" example:"false"`
	Message string `json:"message" example:"Failed to process request"`
	Error   string `json:"error" example:"Failed to parse string at position 0:37..."`
}
