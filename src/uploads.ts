import { Image } from 'react-native';
import { FeaturamaError, FeaturamaErrorCode } from './errors';
import { loadImageManipulator } from './expoImageManipulator';
import { loadImagePicker } from './expoImagePicker';
import type { FeaturamaClient } from './client';
import type { ImagePickerFunction, PickedImage, UploadsConfig } from './types';

const MAX_EDGE = 2048;
const JPEG_QUALITY = 0.8;
const UPLOAD_TIMEOUT = 60000;

/** An image ready for upload. */
export interface LocalImage {
  uri: string;
  contentType: string;
  /** Set after the upload, so that a retry does not send the bytes again. */
  attachmentId?: string;
}

// XMLHttpRequest instead of fetch: Expo replaces the global fetch, and only React Native's
// own network layer reads local files into a Blob on every supported version.
function xhr(method: string, url: string, headers: Record<string, string>, body?: Blob): Promise<XMLHttpRequest> {
  return new Promise((resolve, reject) => {
    const request = new XMLHttpRequest();
    request.open(method, url);
    request.timeout = UPLOAD_TIMEOUT;
    if (!body) request.responseType = 'blob';
    for (const [name, value] of Object.entries(headers)) request.setRequestHeader(name, value);
    request.onload = () => resolve(request);
    request.onerror = () => reject(FeaturamaError.networkError());
    request.ontimeout = () => reject(FeaturamaError.timeout(UPLOAD_TIMEOUT));
    request.send(body);
  });
}

export async function readLocalFile(uri: string): Promise<Blob> {
  const blob = (await xhr('GET', uri, {})).response as Blob | null;
  if (!blob?.size) throw new Error('Image could not be read');
  return blob;
}

export async function putFile(url: string, headers: Record<string, string>, file: Blob): Promise<void> {
  const { status } = await xhr('PUT', url, headers, file);
  if (status < 200 || status >= 300) {
    throw new FeaturamaError(`Upload failed with status ${status}`, FeaturamaErrorCode.UNKNOWN, status);
  }
}

/** The host app's picker, otherwise expo-image-picker when installed, otherwise null. */
export function resolveImagePicker(custom?: ImagePickerFunction): ImagePickerFunction | null {
  if (custom) return custom;
  const picker = loadImagePicker();
  if (!picker) return null;
  return async ({ limit }) => {
    const result = await picker.launchImageLibraryAsync({
      allowsMultipleSelection: limit > 1,
      selectionLimit: limit,
      // Compressed once: by the manipulator when installed, otherwise by the picker.
      quality: loadImageManipulator() ? 1 : JPEG_QUALITY,
    });
    if (result.canceled) return [];
    return (result.assets ?? []).map(({ uri, mimeType, width, height }) =>
      ({ uri, contentType: mimeType, width, height }));
  };
}

function contentTypeOf({ uri, contentType }: PickedImage): string {
  const type = contentType?.toLowerCase()
    ?? `image/${uri.split(/[?#]/)[0].match(/\.(\w+)$/)?.[1]?.toLowerCase() ?? 'jpeg'}`;
  return type === 'image/jpg' ? 'image/jpeg' : type;
}

function imageSize({ uri, width, height }: PickedImage): Promise<{ width: number; height: number }> {
  if (width && height) return Promise.resolve({ width, height });
  return new Promise((resolve, reject) => {
    Image.getSize(uri, (w, h) => resolve({ width: w, height: h }), reject);
  });
}

/** Downscales to JPEG when expo-image-manipulator is installed and checks the project's limits. */
export async function prepareImage(image: PickedImage, uploads: UploadsConfig): Promise<LocalImage> {
  let prepared: LocalImage = { uri: image.uri, contentType: contentTypeOf(image) };
  const manipulator = prepared.contentType === 'image/gif' ? null : loadImageManipulator();
  if (manipulator) {
    const { width, height } = await imageSize(image);
    const resize = width >= height ? { width: MAX_EDGE } : { height: MAX_EDGE };
    const result = await manipulator.manipulateAsync(
      image.uri,
      Math.max(width, height) > MAX_EDGE ? [{ resize }] : [],
      { compress: JPEG_QUALITY, format: 'jpeg' }
    );
    prepared = { uri: result.uri, contentType: 'image/jpeg' };
  }
  if (!uploads.contentTypes.includes(prepared.contentType)) throw new Error('Unsupported image type');
  if ((await readLocalFile(prepared.uri)).size > uploads.maxBytes) throw new Error('Image is too large');
  return prepared;
}

/** Uploads what is still missing, then runs `send` with all attachment IDs. */
export async function sendWithImages<T>(
  client: FeaturamaClient,
  images: LocalImage[],
  send: (attachmentIds: string[]) => Promise<T>
): Promise<T> {
  const attachmentIds: string[] = [];
  for (const image of images) {
    image.attachmentId ??= await client.uploadImage(image);
    attachmentIds.push(image.attachmentId);
  }
  try {
    return await send(attachmentIds);
  } catch (error) {
    // The server may have dropped unused uploads by now. The next try sends them again.
    if (error instanceof FeaturamaError && error.code === FeaturamaErrorCode.VALIDATION_ERROR) {
      for (const image of images) image.attachmentId = undefined;
    }
    throw error;
  }
}
