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
	var first_name, last_name, password, status string

	query := `
			SELECT id, first_name, last_name, password, status
			FROM users
			WHERE email = $1
		`

	if err := pool.QueryRow(c.Context(), query, req.Email).Scan(&id, &first_name, &last_name, &password, &status); err != nil {
		slog.Error("Failed to fetch user details", "error", err.Error())
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"status": false, "message": "Failed to fetch user details. Please try again later"})
	}

	if status == "unverified" {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"status": false, "message": "You haven't verified your email address"})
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
// @Summary		Request email verification OTP
// @Accept		json
// @Produce 	json
// @Param 		request	query	RequestOTPDTO	true	"Query param"
// @Success		200 {object}	model.APIResponse[any]
// @Failure 	400 {object}	model.APIResponseFailed
// @Router		/api/v1/auth/email/request [get]
func requestEmailVerificationOTP(c fiber.Ctx, pool *pgxpool.Pool) error {
	var req RequestOTPDTO

	if err := c.Bind().Query(&req); err != nil {
		slog.Error("Failed to bind request", "error", err.Error())
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"status": false, "message": "Failed to parse query params. Please make sure no required fields are missing", "err": err.Error()})
	}

	var user_id int
	var status string
	if err := pool.QueryRow(c.Context(), "SELECT id, status FROM users WHERE email = $1", req.Email).Scan(&user_id, &status); err != nil {
		slog.Error("Failed to fetch user details", "error", err.Error())
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"status": false, "message": "Failed to process request. Please ensure there's an account with the email"})
	}

	if status != "unverified" {
		slog.Error("Requesting email verification OTP for verified account", "user_id", user_id)
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"status": false, "message": "Your email address has been verified already"})
	}

	otp := utils.GenerateOTP(6)

	if _, err := pool.Exec(c.Context(), "INSERT INTO otps (user_id, email, type, code) VALUES ($1, $2, $3, $4) ON CONFLICT (email, user_id, type) DO UPDATE SET code = EXCLUDED.code, created_at = NOW()", user_id, req.Email, "email-verification", otp); err != nil {
		slog.Error("Failed to save OTP", "error", err.Error())
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"status": false, "message": "Could not generate OTP at the moment. Please try again later"})
	}

	var count int
	if rows, err := pool.Query(c.Context(), "SELECT id FROM limit_logs WHERE email = $1 AND type = 'email-verification'", req.Email); err == nil {
		for rows.Next() {
			count++
		}
	}

	if count >= 3 {
		return c.Status(fiber.StatusTooManyRequests).JSON(fiber.Map{"status": false, "message": "You're being rate-limited. You've requested OTP more than 3 times in the last 24 hours"})
	}

	if _, err := pool.Exec(c.Context(), "INSERT INTO limit_logs (email, type) VALUES ($1, $2)", req.Email, "email-verification"); err != nil {
		slog.Error("Failed to insert row", "error", err.Error())
	}

	return c.JSON(fiber.Map{"status": true, "message": "A verification code has been sent to your email address"})
}

// Base			godoc
// @Tags		Auth
// @Summary		Verify email address
// @Accept		json
// @Produce 	json
// @Param 		request	query	VerifyEmailDTO	true	"Query param"
// @Success		200 {object}	model.APIResponse[any]
// @Failure 	400 {object}	model.APIResponseFailed
// @Router		/api/v1/auth/email/verify [get]
func verifyEmailAddress(c fiber.Ctx, pool *pgxpool.Pool) error {
	var req VerifyEmailDTO

	if err := c.Bind().Query(&req); err != nil {
		slog.Error("Failed to bind request", "error", err.Error())
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"status": false, "message": "Failed to parse query params. Please make sure no required fields are missing", "err": err.Error()})
	}

	var status string
	if err := pool.QueryRow(c.Context(), "SELECT status FROM users WHERE email = $1", req.Email).Scan(&status); err != nil {
		slog.Error("Failed to fetch user details", "error", err.Error())
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"status": false, "message": "Failed to process request. Please ensure there's an account with the email"})
	}

	if status != "unverified" {
		slog.Error("Requesting email verification OTP for verified account", "email", req.Email)
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"status": false, "message": "Failed to process request. Likely you have verified your account before"})
	}

	var code string
	_ = pool.QueryRow(c.Context(), "SELECT code FROM otps WHERE email = $1 AND type = $2", req.Email, "email-verification").Scan(&code)

	if code != req.Code {
		slog.Error("OTP is invalid", "email", req.Email)
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"status": false, "message": "OTP is invalid or has expired. Kindly request another one and try again"})
	}

	if _, err := pool.Exec(c.Context(), "UPDATE users SET status = 'verified' WHERE email = $1", req.Email); err != nil {
		slog.Error("Failed to verify email address", "error", err.Error())
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"status": false, "message": "Could not complete your request at the moment. Please try again later"})
	}

	_, _ = pool.Exec(c.Context(), "DELETE FROM otps WHERE email = $1 AND type = 'email-verification'", req.Email)

	return c.JSON(fiber.Map{"status": true, "message": "Your email address has been verified"})
}

// Base			godoc
// @Tags		Auth
// @Summary		Request password reset OTP
// @Accept		json
// @Produce 	json
// @Param 		request	query	RequestOTPDTO	true	"Query param"
// @Success		200 {object}	model.APIResponse[any]
// @Failure 	400 {object}	model.APIResponseFailed
// @Router		/api/v1/auth/password/request [get]
func requestResetPasswordOTP(c fiber.Ctx, pool *pgxpool.Pool) error {
	var req RequestOTPDTO

	if err := c.Bind().Query(&req); err != nil {
		slog.Error("Failed to bind request", "error", err.Error())
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"status": false, "message": "Failed to parse query params. Please make sure no required fields are missing", "err": err.Error()})
	}

	var user_id int
	var status string
	if err := pool.QueryRow(c.Context(), "SELECT id, status FROM users WHERE email = $1", req.Email).Scan(&user_id, &status); err != nil {
		slog.Error("Failed to fetch user details", "error", err.Error())
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"status": false, "message": "Failed to process request. Please ensure there's an account with the email"})
	}

	if status == "unverified" {
		slog.Error("Requesting OTP for unverified account", "user_id", user_id)
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"status": false, "message": "Your account isn't active. Kindly verify email address before requesting OTP"})
	}

	otp := utils.GenerateOTP(6)

	if _, err := pool.Exec(c.Context(), "INSERT INTO otps (user_id, email, type, code) VALUES ($1, $2, $3, $4) ON CONFLICT (email, user_id, type) DO UPDATE SET code = EXCLUDED.code, created_at = NOW()", user_id, req.Email, "password-request", otp); err != nil {
		slog.Error("Failed to save OTP", "error", err.Error())
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"status": false, "message": "Could not generate OTP at the moment. Please try again later"})
	}

	var count int
	if rows, err := pool.Query(c.Context(), "SELECT id FROM limit_logs WHERE email = $1 AND type = 'password-request'", req.Email); err == nil {
		for rows.Next() {
			count++
		}
	}

	if count >= 3 {
		return c.Status(fiber.StatusTooManyRequests).JSON(fiber.Map{"status": false, "message": "You're being rate-limited. You've requested OTP more than 3 times in the last 24 hours"})
	}

	if _, err := pool.Exec(c.Context(), "INSERT INTO limit_logs (email, type) VALUES ($1, $2)", req.Email, "password-request"); err != nil {
		slog.Error("Failed to insert row", "error", err.Error())
	}

	return c.JSON(fiber.Map{"status": true, "message": "A verification code has been sent to your email address"})
}

// Base			godoc
// @Tags		Auth
// @Summary		Reset password
// @Accept		json
// @Produce 	json
// @Param 		request	body	ResetPasswordDTO	true	"Request body"
// @Success		200 {object}	model.APIResponse[any]
// @Failure 	400 {object}	model.APIResponseFailed
// @Router		/api/v1/auth/password/reset [post]
func resetPassword(c fiber.Ctx, pool *pgxpool.Pool) error {
	var req ResetPasswordDTO

	if err := c.Bind().Body(&req); err != nil {
		slog.Error("Failed to bind request", "error", err.Error())
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"status": false, "message": "Failed to parse query params. Please make sure no required fields are missing", "err": err.Error()})
	}

	var count int
	if rows, err := pool.Query(c.Context(), "SELECT id FROM limit_logs WHERE email = $1 AND type = 'password-reset'"); err == nil {
		for rows.Next() {
			count++
		}
	}

	if count >= 3 {
		return c.Status(fiber.StatusTooManyRequests).JSON(fiber.Map{"status": false, "message": "You're being rate-limited. You've tried to reset password and failed too many times"})
	}

	var code string
	if err := pool.QueryRow(c.Context(), "SELECT code FROM otps WHERE email = $1 AND type = 'password-request'", req.Email).Scan(&code); err != nil {
		slog.Error("Failed to fetch code", "error", err.Error())
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"status": false, "message": "OTP is invalid or has expired. Kindly request a new one and try again"})
	}

	if code != req.Code {
		_, _ = pool.Exec(c.Context(), "INSERT INTO limit_logs (email, type) VALUES ($1, $2)", req.Email, "password-reset")
		slog.Error("Codes do not match", "email", req.Email)
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"status": false, "message": "OTP is invalid. Please note you only have 3 retries in a day"})
	}

	password, _ := bcrypt.GenerateFromPassword([]byte(req.NewPassword), 14)
	if _, err := pool.Exec(c.Context(), "UPDATE users SET password = $1 WHERE email = $2", password, req.Email); err != nil {
		slog.Error("Failed to reset password", "error", err.Error())
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"status": false, "message": "Could not process your request at the moment. Please try again later"})
	}

	_, _ = pool.Exec(c.Context(), "DELETE FROM otps WHERE email = $1 AND type = 'password-request'", req.Email)

	return c.JSON(fiber.Map{"status": true, "message": "Password reset was successful. Kindly proceed to login"})
}
