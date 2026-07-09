package users

import (
	"github.com/gofiber/fiber/v3"
	"github.com/jackc/pgx/v5/pgxpool"
)

func SetupRoutes(app *fiber.App, conn *pgxpool.Pool) {
	app.Post("/api/v1/auth/signup", func(c fiber.Ctx) error {
		return c.JSON(fiber.Map{"status": true, "message": "Successfully signup up user"})
	})
}
