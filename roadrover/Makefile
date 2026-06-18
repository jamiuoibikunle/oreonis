run:
	DATABASE_URL=sqlite://../database/crawler.db?mode=rwc USER_AGENT=SprinterDev/0.1 EMBEDDING_BASE=http://127.0.0.1:8081 RUST_LOG=info cargo run

dev:
	find . -name "*.rs" | entr -r sh -c "make run"
