# Deployment Guide for Amoxt Website v2

This document outlines the deployment setup for the Amoxt Website v2 using GitLab CI/CD to deploy to a Hetzner server.

## Prerequisites

1. **Hetzner Server** with Docker and Docker Compose installed
2. **SSH Access** to the Hetzner server
3. **GitLab Container Registry** access

## Required GitLab CI Variables

Configure the following variables in your GitLab project settings (`Settings > CI/CD > Variables`):

### Server Configuration
- `HETZNER_SERVER_IP` - Your Hetzner server IP address
- `SSH_PRIVATE_KEY` - SSH private key for server access (type: File)
- `SSH_USER` - SSH username (default: `root`)

### Application Environment
- `APP_ENV` - Complete production environment file content (type: File)

### Example APP_ENV Content
```env
# OpenRouter AI API
OPENROUTER_API_KEY=your_openrouter_api_key

# Stripe
STRIPE_PUBLISHABLE_KEY=pk_live_your_stripe_publishable_key
STRIPE_SECRET_KEY=sk_live_your_stripe_secret_key
STRIPE_WEBHOOK_SECRET=whsec_your_webhook_secret

# MongoDB
MONGODB_USER=admin
MONGODB_PASSWORD=your_secure_mongodb_password
MONGODB_DATABASE=amoxt-website
MONGODB_URI=mongodb://admin:your_secure_mongodb_password@mongodb:27017/amoxt-website?authSource=admin

# Project Settings
HOURLY_RATE=20

# MinIO
MINIO_ROOT_USER=minioadmin
MINIO_ROOT_PASSWORD=your_secure_minio_password

# S3
S3_ACCESS_KEY=amoxt
S3_SECRET_KEY=your_secure_s3_secret
S3_BUCKET=amoxt
S3_SERVER_URL=http://minio:9000
```

## Deployment Architecture

### Server Directory Structure
```
~/app/                                    # Main application directory
├── docker-compose.yml                    # Production compose file
├── .env                                  # Environment variables
├── utils/                                # Initialization scripts
│   ├── minio-init.sh
│   └── mongo-init.js
└── volumes/                              # Persistent data storage
    ├── mongodb/                          # MongoDB data persistence
    └── minio/                            # MinIO data persistence
```

### Services Deployed
1. **Next.js Application** - Main web application (Port 80)
2. **MongoDB** - Database service with persistent storage
3. **MinIO** - S3-compatible object storage (Ports 9000, 9001)
4. **MinIO Client** - Initialization service for buckets and users

## Pipeline Workflow

### Build Stage
- Triggers on changes to `main` or `dev` branches
- Uses Kaniko to build production Docker image
- Pushes image to GitLab Container Registry
- Creates build artifacts with image tags

### Deploy Stage
- **Development**: Auto-deploys on `dev` branch
- **Production**: Manual deployment on `main` branch
- SSH to Hetzner server
- Creates directory structure
- Uploads configuration files and scripts
- Deploys using Docker Compose
- Shows deployment status and logs

## Manual Deployment Steps

If you need to deploy manually:

1. **SSH to your server:**
   ```bash
   ssh root@your-server-ip
   ```

2. **Create directory structure:**
   ```bash
   mkdir -p ~/app/utils ~/app/volumes/mongodb ~/app/volumes/minio
   ```

3. **Upload files:**
   ```bash
   # From your local machine
   scp prod/docker-compose.prod.yml root@your-server-ip:~/app/docker-compose.yml
   scp utils/minio-init.sh root@your-server-ip:~/app/utils/minio-init.sh
   scp utils/mongo-init.js root@your-server-ip:~/app/utils/mongo-init.js
   ```

4. **Create .env file on server:**
   ```bash
   # SSH to server and create .env file with your production variables
   nano ~/app/.env
   ```

5. **Set permissions:**
   ```bash
   chmod +x ~/app/utils/minio-init.sh
   ```

6. **Deploy:**
   ```bash
   cd ~/app
   export AMOXT_APP_V2_IMAGE_TAG=latest
   export AMOXT_APP_V2_CI_REGISTRY_IMAGE=your-registry-image-url
   docker-compose pull
   docker-compose up -d
   ```

## Monitoring and Maintenance

### Check Service Status
```bash
cd ~/app && docker-compose ps
```

### View Logs
```bash
cd ~/app && docker-compose logs -f [service-name]
```

### Update Deployment
```bash
cd ~/app && docker-compose pull && docker-compose up -d
```

### Backup Data
```bash
# Backup MongoDB
docker exec amoxt-mongodb mongodump --out /backup

# Backup MinIO
tar -czf minio-backup.tar.gz ~/app/volumes/minio/
```

## Troubleshooting

### Common Issues
1. **SSH Connection Failed**: Check SSH key format and server IP
2. **Docker Image Pull Failed**: Verify GitLab registry access
3. **Service Won't Start**: Check environment variables and logs
4. **Database Connection Issues**: Verify MongoDB initialization

### Useful Commands
```bash
# Check Docker status
docker ps -a

# Restart specific service
docker-compose restart [service-name]

# View detailed logs
docker-compose logs --tail=100 [service-name]

# Clean up unused images
docker system prune -a
```

## Security Considerations

1. **Environment Variables**: Never commit sensitive data to repository
2. **SSH Keys**: Use dedicated deployment keys with minimal permissions
3. **Firewall**: Configure server firewall to allow only necessary ports
4. **SSL/TLS**: Consider setting up reverse proxy with SSL certificates
5. **Database**: Use strong passwords and consider network isolation

## Next Steps

After successful deployment:
1. Set up domain name and SSL certificates
2. Configure monitoring and alerting
3. Set up automated backups
4. Implement log aggregation
5. Consider setting up staging environment
