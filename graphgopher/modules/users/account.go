package users

import (
	"crawler/graphgopher/utils"
	"log/slog"

	"github.com/gofiber/fiber/v3"
	"github.com/jackc/pgx/v5/pgxpool"
)

func getAccount(c fiber.Ctx, pool *pgxpool.Pool) error {
	email := c.Locals("claims").(*utils.AccessClaims).UserID

	query := `
		SELECT
			id, first_name, last_name, status
		FROM users
			WHERE email = $1
	`

	var id int
	var first_name, last_name, status string

	if err := pool.QueryRow(c.Context(), query, email).Scan(&id, &first_name, &last_name, &status); err != nil {
		slog.Error("Failed to fetch account", "error", err.Error())
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"status": false, "message": "Could not fetch account's details at the moment"})
	}

	return c.JSON(fiber.Map{"status": true, "message": "Successfully fetched account's details", "data": GetAccountResponse{
		ID:        id,
		Email:     email,
		FirstName: first_name,
		LastName:  last_name,
		Status:    status,
	}})
}

func updateAccount(c fiber.Ctx, pool *pgxpool.Pool) error {
	var req UpdateAccountDTO

	if err := c.Bind().Body(&req); err != nil {
		slog.Error("Failed to bind request", "error", err.Error())
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"status": false, "message": "Failed to parse request body. Please make sure no required fields are missing", "error": err.Error()})
	}

	uid := c.Locals("claims").(*utils.AccessClaims).UserID

	query := `
		UPDATE users
		SET first_name = COALESCE($1, first_name), last_name = COALESCE($2, last_name)
		WHERE id = $3
	`

	if _, err := pool.Exec(c.Context(), query, req.FirstName, req.LastName, uid); err != nil {
		slog.Error("Failed to update account", "error", err.Error())
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"status": false, "message": "Failed to update account. Please try again later"})
	}

	return c.JSON(fiber.Map{"status": true, "message": "Successfully updated account's details"})
}

func getRoles(c fiber.Ctx, pool *pgxpool.Pool) error {
	var roles = make([]GetRoleResponse, 0)
	uid := c.Locals("claims").(*utils.AccessClaims).UserID

	query := `
		SELECT
			id, title, company, responsibilities, started_at, ended_at, status
		FROM roles
			WHERE user_id = $1
	`

	if rows, err := pool.Query(c.Context(), query, uid); err != nil {
		slog.Error("Failed to get roles", "error", err.Error())
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"status": false, "message": "Failed to get roles"})
	} else {
		for rows.Next() {
			var row GetRoleResponse

			if err := rows.Scan(&row.ID, &row.Title, &row.Company, &row.Responsibilities, &row.StartedAt, &row.EndedAt, &row.Status); err != nil {
				slog.Error("Failed to scan row", "error", err.Error())
				continue
			}

			roles = append(roles, row)
		}
	}

	return c.JSON(fiber.Map{"status": true, "message": "Successfully fetched roles", "data": roles})
}

func addRole(c fiber.Ctx, pool *pgxpool.Pool) error {
	var req AddRoleDTO

	if err := c.Bind().Body(&req); err != nil {
		slog.Error("Failed to bind request", "error", err.Error())
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"status": false, "message": "Failed to parse request body. Please make sure no required fields are missing", "error": err.Error()})
	}

	uid := c.Locals("claims").(*utils.AccessClaims).UserID

	query := `
		INSERT INTO roles (user_id, title, company, responsibilities, started_at, ended_at, status)
		VALUES ($1, $2, $3, $4, $5, $6, $7)
	`

	if _, err := pool.Exec(c.Context(), query, uid, req.Title, req.Company, req.Responsibilities, req.StartedAt, req.EndedAt, req.Status); err != nil {
		slog.Error("Failed to add role", "error", err.Error())
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"status": false, "message": "Failed to add role. Please try again later"})
	}

	return c.JSON(fiber.Map{"status": true, "message": "Successfully added role"})
}

func deleteRole(c fiber.Ctx, pool *pgxpool.Pool) error {
	rid := c.Params("id")
	uid := c.Locals("claims").(*utils.AccessClaims).UserID

	query := "DELETE FROM roles WHERE id = $1 AND user_id = $2"

	if _, err := pool.Exec(c.Context(), query, rid, uid); err != nil {
		slog.Error("Failed to delete role", "error", err.Error())
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"status": false, "message": "Failed to remove role. Please try again later"})
	}

	return c.JSON(fiber.Map{"status": true, "message": "Successfully removed role"})
}

func updateRole(c fiber.Ctx, pool *pgxpool.Pool) error {
	rid := c.Params("id")
	uid := c.Locals("claims").(*utils.AccessClaims).UserID

	var req UpdateRoleDTO

	if err := c.Bind().Body(&req); err != nil {
		slog.Error("Failed to bind request", "error", err.Error())
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"status": false, "message": "Failed to parse request body. Please make sure no required fields are missing", "error": err.Error()})
	}

	query := `
		UPDATE roles SET
				title = COALESCE($3, title),
				company = COALESCE($4, company),
				responsibilities = COALESCE($5, responsibilities),
				started_at = COALESCE($6, started_at),
				ended_at = COALESCE($7, ended_at),
				status = COALESCE($8, status)
		WHERE id = $1 AND user_id = $2
	`

	if _, err := pool.Exec(c.Context(), query, rid, uid, req.Title, req.Company, req.Responsibilities, req.StartedAt, req.EndedAt, req.Status); err != nil {
		slog.Error("Failed to update role", "error", err.Error())
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"status": false, "message": "Failed to update role. Please try again later"})
	}

	return c.JSON(fiber.Map{"status": true, "message": "Successfully updated role"})
}
