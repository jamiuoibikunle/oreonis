FROM golang:1.26-alpine AS build

ENV CGO_ENABLED=0 \
    GOOS=linux \
    GOARCH=amd64

WORKDIR /usr/src/app

COPY go.mod go.sum ./

RUN go mod download

COPY . .

RUN go build -o graphgopher .

FROM alpine:3.23 AS runtime

WORKDIR /usr/src/app

COPY --from=build /usr/src/app/graphgopher ./

EXPOSE 8082

CMD ["./graphgopher"]
