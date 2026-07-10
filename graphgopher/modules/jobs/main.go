package jobs

import (
	"crawler/graphgopher/database"
	"crawler/graphgopher/middlewares"

	"github.com/gofiber/fiber/v3"
	"github.com/jackc/pgx/v5/pgxpool"
)

func SetupRoutes(app *fiber.App, db *database.Database, pool *pgxpool.Pool) {
	api := app.Group("/api/jobs")

	api.Get("/", func(c fiber.Ctx) error {
		return getJobs(c, db)
	})
	api.Use(middlewares.RequireAuth()).Get("/personalized", func(c fiber.Ctx) error {
		return getPersonalized(c, db, pool)
	})
	api.Get("/:id", func(c fiber.Ctx) error {
		return getJob(c, db)
	})
}
