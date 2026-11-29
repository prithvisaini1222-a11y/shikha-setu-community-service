'use client';

import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { getFirebaseStorage } from './client';

const ALLOWED_DOCUMENT_TYPES = new Set([
  'application/pdf',
  'image/jpeg',
  'image/png',
  'image/webp',
]);

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB

export async function uploadVerificationDocument(
  file: File,
  folder: 'institutions' | 'volunteers' | 'profiles' = 'institutions'
): Promise<{ downloadUrl: string; storagePath: string }> {
  const storage = getFirebaseStorage();
  if (!storage) {
    throw new Error('Firebase Storage is not configured in this environment.');
  }

  if (!ALLOWED_DOCUMENT_TYPES.has(file.type)) {
    throw new Error('Only PDF, JPG, PNG, or WebP files are allowed.');
  }

  if (file.size <= 0 || file.size > MAX_UPLOAD_BYTES) {
    throw new Error('File size must be between 1 byte and 5 MB.');
  }

  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 80);
  const storagePath = `kyc/${folder}/${Date.now()}-${safeName}`;
  const storageRef = ref(storage, storagePath);

  await uploadBytes(storageRef, file, {
    contentType: file.type,
    customMetadata: {
      uploadedFrom: 'shikshasetu-web',
    },
  });

  const downloadUrl = await getDownloadURL(storageRef);
  return { downloadUrl, storagePath };
}
