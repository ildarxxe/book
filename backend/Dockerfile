FROM golang:1.22-alpine AS builder

RUN apk add --no-cache git build-base mupdf-dev

WORKDIR /app

COPY go.mod go.sum ./
RUN go mod download

COPY . .
RUN go mod tidy
RUN go build -o server ./cmd/server/main.go

FROM alpine:latest

RUN apk add --no-cache mupdf-tools ca-certificates

WORKDIR /root/

COPY --from=builder /app/server .

EXPOSE 8080

CMD ["./server"]
