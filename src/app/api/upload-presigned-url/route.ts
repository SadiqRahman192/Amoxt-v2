import { NextRequest, NextResponse } from 'next/server';
import { generatePresignedPostPolicy, generateObjectKey } from '@/lib/s3';

// File validation constants
import { FILE_UPLOAD } from '@/lib/constants';

const MAX_FILE_SIZE = FILE_UPLOAD.MAX_FILE_SIZE;
const MAX_FILES = FILE_UPLOAD.MAX_FILES;
// const ALLOWED_MIME_TYPES = [
//   'application/pdf',
//   'application/msword',
//   'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
//   'application/vnd.ms-excel',
//   'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
//   'image/png',
//   'image/jpeg',
//   'image/jpg',
//   'video/mp4',
//   'video/quicktime',
// ];

interface UploadUrlResponse {
  objectKey: string;
  postUrl: string;
  fields: Record<string, string>;
}

export async function POST(request: NextRequest) {
  try {
    const { files, projectId } = await request.json();

    if (!files || !Array.isArray(files) || !projectId) {
      return NextResponse.json(
        { error: 'Files array and project ID are required' },
        { status: 400 }
      );
    }

    // Validate number of files
    if (files.length > MAX_FILES) {
      return NextResponse.json(
        { error: `Maximum ${MAX_FILES} files allowed` },
        { status: 400 }
      );
    }

    // Validate each file
    for (const file of files) {
      if (!file.name || !file.size || !file.type) {
        return NextResponse.json(
          { error: 'Each file must have name, size, and type' },
          { status: 400 }
        );
      }

      // Check file size
      if (file.size > MAX_FILE_SIZE) {
        return NextResponse.json(
          { error: `File ${file.name} exceeds maximum size of 100MB` },
          { status: 400 }
        );
      }

      // Check file type
      // if (!ALLOWED_MIME_TYPES.includes(file.type)) {
      //   return NextResponse.json(
      //     { error: `File type ${file.type} is not allowed for file ${file.name}` },
      //     { status: 400 }
      //   );
      // }
    }

    // Generate presigned POST policies for all files
    const uploadUrls: UploadUrlResponse[] = [];

    for (const file of files) {
      try {
        const objectKey = generateObjectKey(projectId, file.name);
        const { postUrl, fields } = await generatePresignedPostPolicy(
          objectKey,
          file.type,
          MAX_FILE_SIZE
        );
        uploadUrls.push({
          objectKey,
          postUrl,
          fields,
        });
      } catch (error) {
        console.error(`Error generating upload POST policy for ${file.name}:`, error);
        return NextResponse.json(
          { error: `Failed to generate upload POST policy for ${file.name}` },
          { status: 500 }
        );
      }
    }

    return NextResponse.json({
      uploadUrls,
      message: `Generated ${uploadUrls.length} presigned POST upload policies`,
    });

  } catch (error) {
    console.error('Error generating presigned URLs:', error);
    return NextResponse.json(
      { error: 'Failed to generate presigned upload URLs' },
      { status: 500 }
    );
  }
}
