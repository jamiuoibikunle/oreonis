package users

import (
	"fmt"
	"log/slog"

	"github.com/gofiber/fiber/v3"
	"github.com/jackc/pgx/v5/pgxpool"
	"golang.org/x/crypto/bcrypt"
)

func SetupRoutes(app *fiber.App, pool *pgxpool.Pool) {
	app.Post("/api/v1/auth/signup", func(c fiber.Ctx) error {
		var req CreateUserDTO

		if err := c.Bind().Body(&req); err != nil {
			slog.Error("Failed to bind request", "error", err.Error())
			return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"status": false, "message": "Failed to parse request body"})
		}

		password, _ := bcrypt.GenerateFromPassword([]byte(req.Password), 14)

		query := `
			INSERT INTO users (email, password, first_name, last_name)
			VALUES ($1, $2, $3, $4)
			RETURNING id
		`

		if _, err := pool.Exec(c.Context(), query, req.Email, string(password), req.FirstName, req.LastName); err != nil {
			slog.Error("Failed to create user account", "error", err.Error())
			return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"status": false, "message": "Could not create an account for you at the moment. Kindly check you're not using a duplicate email"})
		}

		return c.JSON(fiber.Map{"status": true, "message": fmt.Sprintf("Successfully signup up as %s %s", req.FirstName, req.LastName)})
	})

	app.Post("/api/v1/auth/login", func(c fiber.Ctx) error {
		var req LoginUserDTO

		if err := c.Bind().Body(&req); err != nil {
			slog.Error("Failed to bind request", "error", err.Error())
			return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"status": false, "message": "Failed to parse request body"})
		}

		var first_name, last_name, password string

		query := `
			SELECT first_name, last_name, password
			FROM users
			WHERE email = $1
		`

		if err := pool.QueryRow(c.Context(), query, req.Email).Scan(&first_name, &last_name, &password); err != nil {
			slog.Error("Failed to fetch user details", "error", err.Error())
			return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"status": false, "message": "Failed to fetch user details. Please try again later"})
		}

		if err := bcrypt.CompareHashAndPassword([]byte(password), []byte(req.Password)); err != nil {
			slog.Error("Failed to authenticate user", "error", err.Error())
			return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"status": false, "message": "Login credentials are invalid"})
		}

		return c.JSON(fiber.Map{"status": true, "message": fmt.Sprintf("Successfully signed in as %s %s", first_name, last_name)})
	})
}
