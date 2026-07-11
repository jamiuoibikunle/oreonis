package users

import (
	"crawler/graphgopher/utils"
	"fmt"
	"log/slog"

	"github.com/gofiber/fiber/v3"
	"github.com/jackc/pgx/v5/pgxpool"
	"golang.org/x/crypto/bcrypt"
)

func signup(c fiber.Ctx, pool *pgxpool.Pool) error {
	var req CreateUserDTO

	if err := c.Bind().Body(&req); err != nil {
		slog.Error("Failed to bind request", "error", err.Error())
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"status": false, "message": "Failed to parse request body. Please make sure no required fields are missing", "error": err.Error()})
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

	return c.JSON(fiber.Map{"status": true, "message": fmt.Sprintf("Successfully signed up as %s %s. Kindly login to continue", req.FirstName, req.LastName)})
}

func login(c fiber.Ctx, pool *pgxpool.Pool) error {
	var req LoginUserDTO

	if err := c.Bind().Body(&req); err != nil {
		slog.Error("Failed to bind request", "error", err.Error())
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"status": false, "message": "Failed to parse request body. Please make sure no required fields are missing", "error": err.Error()})
	}

	var id int
	var first_name, last_name, password string

	query := `
			SELECT id, first_name, last_name, password
			FROM users
			WHERE email = $1
		`

	if err := pool.QueryRow(c.Context(), query, req.Email).Scan(&id, &first_name, &last_name, &password); err != nil {
		slog.Error("Failed to fetch user details", "error", err.Error())
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"status": false, "message": "Failed to fetch user details. Please try again later"})
	}

	if err := bcrypt.CompareHashAndPassword([]byte(password), []byte(req.Password)); err != nil {
		slog.Error("Failed to authenticate user", "error", err.Error())
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"status": false, "message": "Login credentials are invalid"})
	}

	token, _ := utils.IssueToken(id, req.Email)

	return c.JSON(fiber.Map{"status": true, "message": fmt.Sprintf("Successfully signed in as %s %s", first_name, last_name), "token": token})
}
