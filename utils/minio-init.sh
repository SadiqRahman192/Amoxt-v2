#!/bin/sh
set -e

# Add MinIO alias
mc alias set amoxt-minio http://minio:9000 "$MINIO_ROOT_USER" "$MINIO_ROOT_PASSWORD"

# Create bucket if it doesn't exist
mc mb --ignore-existing amoxt-minio/$S3_BUCKET

# Create new user if S3_ACCESS_KEY and S3_SECRET_KEY are set and different from root
if [ "$S3_ACCESS_KEY" != "$MINIO_ROOT_USER" ]; then
  mc admin user add amoxt-minio "$S3_ACCESS_KEY" "$S3_SECRET_KEY"
  mc admin policy attach amoxt-minio --user "$S3_ACCESS_KEY" readwrite
fi

# Set public policy if needed (optional, comment out if not desired)
# mc anonymous set amoxt-minio/$S3_BUCKET download

echo "MinIO initialization complete." 