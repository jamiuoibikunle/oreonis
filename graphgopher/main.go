package main

import (
	"context"
	"crawler/graphgopher/database"
	"crawler/graphgopher/modules/health"
	"crawler/graphgopher/modules/jobs"
	"crawler/graphgopher/modules/users"
	"crawler/graphgopher/workers"
	"database/sql"
	"embed"
	"log"
	"os"

	"time"

	"log/slog"

	"github.com/go-playground/validator/v10"
	"github.com/gofiber/contrib/v3/swaggo"
	"github.com/gofiber/fiber/v3"
	"github.com/gofiber/fiber/v3/middleware/cors"
	"github.com/gofiber/fiber/v3/middleware/limiter"
	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/pressly/goose/v3"

	_ "crawler/graphgopher/docs"

	_ "github.com/jackc/pgx/v5/stdlib"
	_ "github.com/joho/godotenv/autoload"
	_ "modernc.org/sqlite"
)

//go:embed database/migrations/*.sql
var migrations embed.FS

type Validator struct {
	validate *validator.Validate
}

func (v *Validator) Validate(out any) error {
	return v.validate.Struct(out)
}

func migrateDB() {
	db, err := sql.Open("pgx", os.Getenv("POSTGRES_DATABASE_URL"))
	if err != nil {
		slog.Error("Failed to migrate DB", "error", err.Error())
		return
	}

	goose.SetBaseFS(migrations)
	if err = goose.SetDialect("postgres"); err != nil {
		slog.Error("Failed to migrate DB", "error", err.Error())
		return
	}

	if err = goose.Up(db, "database/migrations"); err != nil {
		slog.Error("Failed to migrate DB", "error", err.Error())
		return
	}
}

// @title	Oreonis API
// @version 1.0
// @description	The documentation of Oreonis API. Please note this API is under constant development and may change often.

// @contact.name	API Support
// @contact.email	support@oreonis.ng

// @schemes			https http
//
// @securityDefinitions.apikey	BearerAuth
// @in			header
// @description	Type "Bearer" followed by a space and your JWT
// @name		Authorization
func main() {
	slog.Info("Starting graphgropher")

	sqlite_database_url := os.Getenv("SQLITE_DATABASE_URL")
	if len(sqlite_database_url) == 0 {
		sqlite_database_url = "/database/crawler.db"
	}

	db, err := database.New(sqlite_database_url)
	if err != nil {
		slog.Error("Failed to open database", "error", err.Error())
		return
	}
	defer db.Close()

	pool, err := pgxpool.New(context.Background(), os.Getenv("POSTGRES_DATABASE_URL"))
	if err != nil {
		slog.Error("Failed to open database", "error", err.Error())
		return
	}
	defer pool.Close()

	db.Get().Exec("PRAGMA journal_mode=WAL")
	db.Get().Exec("PRAGMA busy_timeout=5000")

	migrateDB()

	app := fiber.New(fiber.Config{
		StructValidator: &Validator{validate: validator.New()},
	})

	app.Use(cors.New())
	app.Use(limiter.New(limiter.Config{
		Max:        20,
		Expiration: 10 * time.Second,
	}))

	app.Get("/swagger/*", swaggo.HandlerDefault)

	app.Get("/", health.Welcome)
	app.Get("/health", health.Health)

	jobs.SetupRoutes(app, db, pool)
	users.SetupRoutes(app, pool)

	go workers.Run(db)
	go workers.PruneDatabase(pool)

	log.Fatal(app.Listen(":8082"))
}
