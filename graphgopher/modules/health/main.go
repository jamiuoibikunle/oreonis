package health

import (
	"crawler/graphgopher/model"

	"github.com/gofiber/fiber/v3"
)

// Base			godoc
// @Tags		Health
// @Summary		Show welcome page
// @Produce 	json
// @Success		200 {object}	model.APIResponse[any]
// @Failure 	400 {object}	model.APIResponseFailed
// @Router		/ [get]
func Welcome(c fiber.Ctx) error {
	return c.JSON(model.APIResponse[any]{Status: true, Message: "Welcome to Oreonis API"})
}

// Base			godoc
// @Tags		Health
// @Summary		Check health status
// @Produce 	json
// @Success		200 {object}	model.APIResponse[any]
// @Failure 	400 {object}	model.APIResponseFailed
// @Router		/health [get]
func Health(c fiber.Ctx) error {
	return c.JSON(model.APIResponse[any]{Status: true, Message: "OK"})
}
