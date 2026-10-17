package users

import (
	"crawler/graphgopher/middlewares"

	"github.com/gofiber/fiber/v3"
	"github.com/jackc/pgx/v5/pgxpool"
)

func SetupRoutes(app *fiber.App, pool *pgxpool.Pool) {
	auth := app.Group("/api/v1/auth")
	auth.Post("/signup", func(c fiber.Ctx) error {
		return signup(c, pool)
	})
	auth.Post("/login", func(c fiber.Ctx) error {
		return login(c, pool)
	})
	auth.Get("/email/request", func(c fiber.Ctx) error {
		return requestEmailVerificationOTP(c, pool)
	})
	auth.Get("/email/verify", func(c fiber.Ctx) error {
		return verifyEmailAddress(c, pool)
	})
	auth.Get("/password/request", func(c fiber.Ctx) error {
		return requestResetPasswordOTP(c, pool)
	})
	auth.Post("/password/reset", func(c fiber.Ctx) error {
		return resetPassword(c, pool)
	})

	account := app.Group("/api/v1/account")
	account.Use(middlewares.RequireAuth())
	account.Get("", func(c fiber.Ctx) error {
		return getAccount(c, pool)
	})
	account.Put("/update", func(c fiber.Ctx) error {
		return updateAccount(c, pool)
	})
	account.Post("/roles/add", func(c fiber.Ctx) error {
		return addRole(c, pool)
	})
	account.Get("/roles", func(c fiber.Ctx) error {
		return getRoles(c, pool)
	})
	account.Put("/roles/:id", func(c fiber.Ctx) error {
		return updateRole(c, pool)
	})
	account.Delete("/roles/:id", func(c fiber.Ctx) error {
		return deleteRole(c, pool)
	})
}
