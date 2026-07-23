package jobs

import (
	"crawler/graphgopher/database"
	"crawler/graphgopher/middlewares"

	"github.com/gofiber/fiber/v3"
	"github.com/jackc/pgx/v5/pgxpool"
)

func SetupRoutes(app *fiber.App, db *database.Database, pool *pgxpool.Pool) {
	api := app.Group("/api/jobs")
	vapi := app.Group("/api/v1/jobs")

	api.Use(middlewares.OptionalAuth()).Get("/", func(c fiber.Ctx) error {
		return getJobs(c, db, pool)
	})
	api.Get("/:id", func(c fiber.Ctx) error {
		return getJob(c, db)
	})
	vapi.Use(middlewares.OptionalAuth()).Get("/", func(c fiber.Ctx) error {
		return getJobs(c, db, pool)
	})
	vapi.Use(middlewares.OptionalAuth()).Get("/feed", func(c fiber.Ctx) error {
		return getFeed(c, db, pool)
	})
	vapi.Get("/:id", func(c fiber.Ctx) error {
		return getJob(c, db)
	})
}
