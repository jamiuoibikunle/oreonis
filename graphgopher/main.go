package main

import (
	"crawler/graphgopher/database"
	"crawler/graphgopher/modules/jobs"
	_ "embed"
	"log"

	"time"

	"log/slog"

	"github.com/gofiber/fiber/v3"
	"github.com/gofiber/fiber/v3/middleware/cors"
	"github.com/gofiber/fiber/v3/middleware/limiter"
	_ "github.com/joho/godotenv/autoload"
	_ "modernc.org/sqlite"
)

func main() {
	slog.Info("Starting graphgropher")

	db, err := database.New("/database/crawler.db")
	if err != nil {
		slog.Error("Failed to open database", "error", err.Error())
		return
	}
	defer db.Close()

	db.Get().Exec("PRAGMA journal_mode=WAL")
	db.Get().Exec("PRAGMA busy_timeout=5000")

	app := fiber.New()

	app.Use(cors.New())
	app.Use(limiter.New(limiter.Config{
		Max:        20,
		Expiration: 10 * time.Second,
	}))

	app.Get("/", func(c fiber.Ctx) error {
		return c.JSON(fiber.Map{"status": true, "message": "Welcome to graphgropher API"})
	})

	app.Get("/health", func(c fiber.Ctx) error {
		return c.JSON(fiber.Map{"status": true, "message": "OK"})
	})

	jobs.SetupRoutes(app, db)

	log.Fatal(app.Listen(":8082"))
}
