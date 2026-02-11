package config

import (
	"os"
)

type Config struct {
	ServerPort          string
	DBHost              string
	DBPort              string
	DBUser              string
	DBPassword          string
	DBName              string
	MinioEndpoint       string
	MinioPublicEndpoint string
	MinioUser           string
	MinioPass           string
	MinioBucket         string
	RedisHost           string
	RedisPort           string
}

func Load() *Config {
	return &Config{
		ServerPort:          getEnv("SERVER_PORT", "8080"),
		DBHost:              getEnv("DB_HOST", "localhost"),
		DBPort:              getEnv("DB_PORT", "5432"),
		DBUser:              getEnv("POSTGRES_USER", "postgres"),
		DBPassword:          getEnv("POSTGRES_PASSWORD", "postgres"),
		DBName:              getEnv("POSTGRES_DB", "flipbook"),
		MinioEndpoint:       getEnv("MINIO_ENDPOINT", "localhost:9000"),
		MinioPublicEndpoint: getEnv("MINIO_PUBLIC_ENDPOINT", "localhost:9000"),
		MinioUser:           getEnv("MINIO_ROOT_USER", "minioadmin"),
		MinioPass:           getEnv("MINIO_ROOT_PASSWORD", "minioadmin"),
		MinioBucket:         getEnv("MINIO_BUCKET", "books"),
		RedisHost:           getEnv("REDIS_HOST", "redis"),
		RedisPort:           getEnv("REDIS_PORT", "6379"),
	}
}

func getEnv(key, fallback string) string {
	if value, exists := os.LookupEnv(key); exists {
		return value
	}
	return fallback
}
