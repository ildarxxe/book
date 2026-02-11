package storage

import (
	"context"
	"fmt"
	"io"
	"strings"
	"time"

	"flipbook/internal/config"

	"github.com/minio/minio-go/v7"
	"github.com/minio/minio-go/v7/pkg/credentials"
)

type Client struct {
	minioClient    *minio.Client
	bucket         string
	endpoint       string
	publicEndpoint string
}

func New(cfg *config.Config) (*Client, error) {
	minioClient, err := minio.New(cfg.MinioEndpoint, &minio.Options{
		Creds:  credentials.NewStaticV4(cfg.MinioUser, cfg.MinioPass, ""),
		Secure: false,
	})
	if err != nil {
		return nil, fmt.Errorf("failed to init minio: %w", err)
	}

	return &Client{
		minioClient:    minioClient,
		bucket:         cfg.MinioBucket,
		endpoint:       cfg.MinioEndpoint,
		publicEndpoint: cfg.MinioPublicEndpoint,
	}, nil
}

func (c *Client) UploadFile(ctx context.Context, objectName string, filePath string, contentType string) error {
	_, err := c.minioClient.FPutObject(ctx, c.bucket, objectName, filePath, minio.PutObjectOptions{
		ContentType: contentType,
	})
	if err != nil {
		return fmt.Errorf("failed to upload file: %w", err)
	}
	return nil
}

func (c *Client) ListObjects(ctx context.Context, prefix string) <-chan minio.ObjectInfo {
	return c.minioClient.ListObjects(ctx, c.bucket, minio.ListObjectsOptions{
		Prefix:    prefix,
		Recursive: true,
	})
}

func (c *Client) RemoveObject(ctx context.Context, objectName string) error {
	return c.minioClient.RemoveObject(ctx, c.bucket, objectName, minio.RemoveObjectOptions{})
}

func (c *Client) GetObject(ctx context.Context, objectName string) (io.ReadCloser, error) {
	return c.minioClient.GetObject(ctx, c.bucket, objectName, minio.GetObjectOptions{})
}

func (c *Client) GetPresignedURL(ctx context.Context, objectName string) (string, error) {
	expiry := time.Hour * 1
	u, err := c.minioClient.PresignedGetObject(ctx, c.bucket, objectName, expiry, nil)
	if err != nil {
		return "", err
	}

	res := u.String()
	if c.endpoint != c.publicEndpoint {
		res = strings.Replace(res, c.endpoint, c.publicEndpoint, 1)
	}

	return res, nil
}
