package users

import (
	"crawler/graphgopher/model"
	"crawler/graphgopher/utils"
	"fmt"
	"log/slog"

	"github.com/gofiber/fiber/v3"
	"github.com/jackc/pgx/v5/pgxpool"
	"golang.org/x/crypto/bcrypt"
)

// Base			godoc
// @Tags		Auth
// @Summary		Register an account
// @Accept		json
// @Produce 	json
// @Param 		request	body	CreateUserDTO	true	"Signup payload"
// @Success		200 {object}	model.APIResponse[any]
// @Failure 	400 {object}	model.APIResponseFailed
// @Router		/api/v1/auth/signup [post]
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
		return c.Status(fiber.StatusBadRequest).JSON(model.APIResponseFailed{Status: false, Message: "Could not create an account for you at the moment. Kindly check you're not using a duplicate email"})
	}

	return c.JSON(model.APIResponse[any]{Status: true, Message: fmt.Sprintf("Successfully signed up as %s %s. Kindly login to continue", req.FirstName, req.LastName)})
}

// Base			godoc
// @Tags		Auth
// @Summary		Sign in to account
// @Accept		json
// @Produce 	json
// @Param 		request	body	LoginUserDTO	true	"Login payload"
// @Success		200 {object}	model.APIResponse[any]
// @Failure 	400 {object}	model.APIResponseFailed
// @Router		/api/v1/auth/login [post]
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

// Base			godoc
// @Tags		Auth
// @Summary		Request password reset OTP
// @Accept		json
// @Produce 	json
// @Param 		request	query	ResetPasswordDTO	true	"Query param"
// @Success		200 {object}	model.APIResponse[any]
// @Failure 	400 {object}	model.APIResponseFailed
// @Router		/api/v1/auth/password/request [get]
func requestOTP(c fiber.Ctx, pool *pgxpool.Pool) error {
	var req ResetPasswordDTO

	if err := c.Bind().Query(&req); err != nil {
		slog.Error("Failed to bind request", "error", err.Error())
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"status": false, "message": "Failed to parse query params. Please make sure no required fields are missing", "err": err.Error()})
	}

	var user_id int
	if err := pool.QueryRow(c.Context(), "SELECT id FROM users WHERE email = $1", req.Email).Scan(&user_id); err != nil {
		slog.Error("Failed to fetch user details", "error", err.Error())
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"status": false, "message": "Failed to process request. Please ensure there's an account with the email"})
	}

	otp := utils.GenerateOTP(6)

	if _, err := pool.Exec(c.Context(), "INSERT INTO otps (user_id, email, type, code) VALUES ($1, $2, $3, $4) ON CONFLICT (email, user_id, type) DO UPDATE SET code = EXCLUDED.code, created_at = NOW()", user_id, req.Email, "reset-password", otp); err != nil {
		slog.Error("Failed to save OTP", "error", err.Error())
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"status": false, "message": "Could not generate OTP at the moment. Please try again later"})
	}

	var count int
	if rows, err := pool.Query(c.Context(), "SELECT id FROM limit_logs WHERE email = $1 AND type = 'reset-password'", req.Email); err == nil {
		for rows.Next() {
			count++
		}
	}

	if count >= 3 {
		return c.Status(fiber.StatusTooManyRequests).JSON(fiber.Map{"status": false, "message": "You're being rate-limited. You've requested OTP more than 3 times in the last 24 hours"})
	}

	if _, err := pool.Exec(c.Context(), "INSERT INTO limit_logs (email, type) VALUES ($1, $2)", req.Email, "reset-password"); err != nil {
		slog.Error("Failed to insert row", "error", err.Error())
	}

	return c.JSON(fiber.Map{"status": true, "message": "A verification code has been sent to your email address"})
}
