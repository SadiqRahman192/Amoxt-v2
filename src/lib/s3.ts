import { Client, PostPolicy } from 'minio';
import url from 'url';

// Parse S3 URLs from environment
import { S3_CONFIG, FILE_UPLOAD } from './constants';

const S3_SERVER_URL = process.env.S3_SERVER_URL || S3_CONFIG.DEFAULT_SERVER_URL;
const S3_CLIENT_URL = process.env.S3_CLIENT_URL || S3_CONFIG.DEFAULT_CLIENT_URL;

function parseUrlParts(s3Url: string) {
  const parsed = url.parse(s3Url);
  return {
    protocol: parsed.protocol?.replace(':', '') || 'http',
    host: parsed.hostname || 'localhost',
    port: parsed.port ? parseInt(parsed.port) : (parsed.protocol === 'https:' ? 443 : 80),
    ssl: parsed.protocol === 'https:'
  };
}

const serverParts = parseUrlParts(S3_SERVER_URL);
const clientParts = parseUrlParts(S3_CLIENT_URL);

// Initialize MinIO client using S3_SERVER_URL
const minioClient = new Client({
  endPoint: serverParts.host,
  port: serverParts.port,
  useSSL: serverParts.ssl,
  accessKey: process.env.S3_ACCESS_KEY || 'minioadmin',
  secretKey: process.env.S3_SECRET_KEY || 'minioadmin123',
});

const BUCKET_NAME = process.env.S3_BUCKET || 'amoxt';

// Generate presigned URL for file upload
export async function generatePresignedUploadUrl(
  objectKey: string,
  expirySeconds: number = S3_CONFIG.UPLOAD_EXPIRY
): Promise<string> {
  try {
    const presignedUrl = await minioClient.presignedPutObject(
      BUCKET_NAME,
      objectKey,
      expirySeconds
    );
    return presignedUrl;
  } catch (error) {
    console.error('Error generating presigned URL:', error);
    throw error;
  }
}

// Generate presigned URL for file download
export async function generatePresignedDownloadUrl(
  objectKey: string,
  expirySeconds: number = S3_CONFIG.PRESIGNED_URL_EXPIRY
): Promise<string> {
  try {
    const presignedUrl = await minioClient.presignedGetObject(
      BUCKET_NAME,
      objectKey,
      expirySeconds
    );
    return presignedUrl;
  } catch (error) {
    console.error('Error generating presigned download URL:', error);
    throw error;
  }
}

// Get file info
export async function getFileInfo(objectKey: string) {
  try {
    const stat = await minioClient.statObject(BUCKET_NAME, objectKey);
    return stat;
  } catch (error) {
    console.error('Error getting file info:', error);
    throw error;
  }
}

// Delete file
export async function deleteFile(objectKey: string) {
  try {
    await minioClient.removeObject(BUCKET_NAME, objectKey);
  } catch (error) {
    console.error('Error deleting file:', error);
    throw error;
  }
}

// List objects in bucket with optional prefix
export async function listObjects(prefix?: string): Promise<string[]> {
  try {
    const objects: string[] = [];
    const stream = minioClient.listObjects(BUCKET_NAME, prefix || '', true);
    
    return new Promise((resolve, reject) => {
      stream.on('data', (obj: { name: string }) => {
        objects.push(obj.name);
      });
      stream.on('error', reject);
      stream.on('end', () => {
        resolve(objects);
      });
    });
  } catch (error) {
    console.error('Error listing objects:', error);
    throw error;
  }
}

// Get object metadata including creation date
export async function getObjectMetadata(objectKey: string) {
  try {
    const stat = await minioClient.statObject(BUCKET_NAME, objectKey);
    return {
      name: objectKey,
      size: stat.size,
      lastModified: stat.lastModified,
      etag: stat.etag,
      contentType: stat.metaData?.['content-type'] || 'application/octet-stream'
    };
  } catch (error) {
    console.error('Error getting object metadata:', error);
    throw error;
  }
}

// Clean up old files (30+ days old)
export async function cleanupOldFiles(daysOld: number = 30): Promise<{
  deletedFiles: string[];
  errors: string[];
  totalDeleted: number;
  totalErrors: number;
}> {
  const deletedFiles: string[] = [];
  const errors: string[] = [];
  const cutoffDate = new Date();
  cutoffDate.setDate(cutoffDate.getDate() - daysOld);

  try {
    console.log(`Starting cleanup of files older than ${daysOld} days (before ${cutoffDate.toISOString()})`);
    
    // List all objects in the bucket
    const allObjects = await listObjects();
    console.log(`Found ${allObjects.length} total objects in bucket`);

    // Process each object
    for (const objectKey of allObjects) {
      try {
        const metadata = await getObjectMetadata(objectKey);
        
        // Check if file is older than the cutoff date
        if (metadata.lastModified < cutoffDate) {
          console.log(`Deleting old file: ${objectKey} (last modified: ${metadata.lastModified.toISOString()})`);
          await deleteFile(objectKey);
          deletedFiles.push(objectKey);
        }
      } catch (error) {
        const errorMsg = `Error processing ${objectKey}: ${error}`;
        console.error(errorMsg);
        errors.push(errorMsg);
      }
    }

    console.log(`Cleanup completed. Deleted ${deletedFiles.length} files, ${errors.length} errors`);
    
    return {
      deletedFiles,
      errors,
      totalDeleted: deletedFiles.length,
      totalErrors: errors.length
    };
  } catch (error) {
    console.error('Error during cleanup:', error);
    throw error;
  }
}

// Generate presigned POST policy for file upload
export async function generatePresignedPostPolicy(
  objectKey: string,
  fileType: string,
  maxFileSize: number = FILE_UPLOAD.MAX_FILE_SIZE,
  expirySeconds: number = S3_CONFIG.UPLOAD_EXPIRY
): Promise<{ postUrl: string; fields: Record<string, string> }> {
  try {
    const policy = new PostPolicy();
    policy.setBucket(BUCKET_NAME);
    policy.setKey(objectKey);
    policy.setContentType(fileType);
    policy.setContentLengthRange(1, maxFileSize);
    const expires = new Date(Date.now() + expirySeconds * 1000);
    policy.setExpires(expires);
    const result = await minioClient.presignedPostPolicy(policy);
    // result: { postURL, formData }
    return { postUrl: convertToPublicUrl(result.postURL), fields: result.formData };
  } catch (error) {
    console.error('Error generating presigned POST policy:', error);
    throw error;
  }
}

// Generate object key with proper structure
export function generateObjectKey(
  projectId: string,
  originalFilename: string
): string {
  const now = new Date();
  const yearMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  const randomString = Math.random().toString(36).substring(2, 15);
  const randomString2 = Math.random().toString(36).substring(2, 15);
  const sanitizedFilename = originalFilename.replace(/[^a-zA-Z0-9.-]/g, '_');
  return `${yearMonth}/${projectId}-${randomString}-${randomString}/${randomString2}-${sanitizedFilename}`;
}

// Get public URL for uploaded file (for frontend)
export function getPublicUrl(objectKey: string): string {
  return `${clientParts.protocol}://${clientParts.host}:${clientParts.port}/${BUCKET_NAME}/${objectKey}`;
}

export function convertToPublicUrl(unsignedUrl: string): string {
  return unsignedUrl.replace(`${serverParts.protocol}://${serverParts.host}:${serverParts.port}`, `${clientParts.protocol}://${clientParts.host}:${clientParts.port}`);
}

export { minioClient as minioClient, BUCKET_NAME, S3_SERVER_URL, S3_CLIENT_URL, serverParts, clientParts };
