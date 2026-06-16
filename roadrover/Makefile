run:
	DATABASE_URL=sqlite://../database/crawler.db?mode=rwc RUST_LOG=info cargo run

dev:
	find . -name "*.rs" | entr -r sh -c "make run"
