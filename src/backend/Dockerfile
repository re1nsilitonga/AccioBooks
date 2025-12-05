# Multi-stage build for Go backend
FROM golang:1.24-alpine AS builder

# Install build dependencies
RUN apk add --no-cache git

WORKDIR /app

# Copy go.mod files for all modules
COPY go.mod go.sum ./
COPY ImageProcess/go.mod ImageProcess/go.sum ./ImageProcess/
COPY TextProcess/go.mod TextProcess/go.sum ./TextProcess/

# Download dependencies
RUN go mod download
RUN cd ImageProcess && go mod download
RUN cd TextProcess && go mod download

# Copy source code
COPY . .

# Build the binaries
RUN go build -o server .
RUN cd ImageProcess && go build -o image_preprocessing.exe .
RUN cd TextProcess && go build -o text_preprocessing.exe .

# Runtime stage
FROM alpine:latest

RUN apk add --no-cache ca-certificates

WORKDIR /app

# Copy built binaries
COPY --from=builder /app/server /app/
COPY --from=builder /app/ImageProcess/image_preprocessing.exe /app/ImageProcess/
COPY --from=builder /app/TextProcess/text_preprocessing.exe /app/TextProcess/

# Create necessary directories
RUN mkdir -p /app/data

# Set environment variable to skip binary builds (already built in Docker)
ENV SKIP_BUILD=1

# Expose port 8000 (keeping original port as requested)
EXPOSE 8000

# Run the server
CMD ["/app/server"]
