FROM python:3.11.8-slim AS builder

COPY --from=ghcr.io/astral-sh/uv:latest /uv /usr/local/bin/uv

WORKDIR /usr/src/app

COPY pyproject.toml uv.lock ./

RUN uv sync --frozen --no-dev --no-cache

FROM python:3.11.8-slim

WORKDIR /usr/src/app

COPY --from=builder /usr/src/app/.venv .venv
COPY . .

ENV PATH="/usr/src/app/.venv/bin:$PATH"

EXPOSE 50051

CMD ["python", "-m", "main"]
