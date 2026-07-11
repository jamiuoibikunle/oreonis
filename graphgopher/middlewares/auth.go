package middlewares

import (
	"crawler/graphgopher/utils"
	"log/slog"
	"strings"

	"github.com/gofiber/fiber/v3"
)

func RequireAuth() fiber.Handler {
	return func(c fiber.Ctx) error {
		authorization := c.Request().Header.Peek("Authorization")
		token := strings.Replace(string(authorization), "Bearer ", "", 1)

		claims, err := utils.ParseAndValidate(token)
		if err != nil {
			slog.Error("Invalid token", "error", err.Error())
			return c.Status(fiber.StatusUnauthorized).JSON(fiber.Map{"status": false, "message": "Could not authorize request. Kindly check you're signed in to the right account"})
		}

		c.Locals("claims", claims)

		return c.Next()
	}
}

func OptionalAuth() fiber.Handler {
	return func(c fiber.Ctx) error {
		authorization := c.Request().Header.Peek("Authorization")
		token := strings.Replace(string(authorization), "Bearer ", "", 1)

		claims, err := utils.ParseAndValidate(token)
		if err != nil {
			return c.Next()
		}

		c.Locals("claims", claims)

		return c.Next()
	}
}
