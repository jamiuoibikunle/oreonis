package database

import (
	"database/sql"
	"embed"
)

type Database struct {
	conn *sql.DB
}

//go:embed migrations/*.sql
var migrations embed.FS

func New(path string) (*Database, error) {
	conn, err := sql.Open("sqlite", path)
	if err != nil {
		return nil, err
	}

	if err := conn.Ping(); err != nil {
		return nil, err
	}

	return &Database{conn}, nil
}

func (db *Database) Close() error {
	return db.conn.Close()
}

func (db *Database) Get() *sql.DB {
	return db.conn
}
