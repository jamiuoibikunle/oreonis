package main

import "database/sql"

type Database struct {
	conn *sql.DB
}

func openDatabase() (*Database, error) {
	conn, err := sql.Open("sqlite3", "../database/crawler.db")
	if err != nil {
		return nil, err
	}

	if err := conn.Ping(); err != nil {
		return nil, err
	}

	return &Database{conn}, nil
}

func (db *Database) closeConnection() error {
	return db.conn.Close()
}

func (db *Database) getConn() *sql.DB {
	return db.conn
}
