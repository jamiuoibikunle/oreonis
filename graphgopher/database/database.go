package database

import (
	"database/sql"
	"embed"
	"log/slog"

	"github.com/pressly/goose/v3"
)

type Database struct {
	conn *sql.DB
}

//go:embed migrations/*.sql
var migrations embed.FS

func New(path string) (*Database, error) {
	conn, err := sql.Open("sqlite3", path)
	if err != nil {
		return nil, err
	}

	if err := conn.Ping(); err != nil {
		return nil, err
	}

	return &Database{conn}, nil
}

func Migrate(db *Database) error {
	goose.SetBaseFS(migrations)

	if err := goose.SetDialect("sqlite3"); err != nil {
		slog.Error("Database", "error", err.Error())
	}

	if err := goose.Up(db.conn, "migrations"); err != nil {
		slog.Error("Database", "error", err.Error())
	}

	return nil
}

func (db *Database) Close() error {
	return db.conn.Close()
}

func (db *Database) Get() *sql.DB {
	return db.conn
}
