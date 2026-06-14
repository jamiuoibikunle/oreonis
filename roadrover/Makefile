run:
	DATABASE_URL=sqlite://../database/crawl.db RUST_LOG=info cargo run

dev:
	find . -name "*.rs" | entr -r sh -c "make run"
