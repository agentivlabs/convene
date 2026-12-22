// Demo-only stand-in for src/lib/imageCompression.ts so Vite emits no worker chunk.
export type {
  CompressImageFileResult,
  CompressStashImageResult,
  CompressedStashImage,
  ImageCompressionFailureReason,
} from "../../../src/lib/imageCompression";

const unavailable = () =>
  Promise.reject(new Error("Image handling is unavailable in the offline preview."));

export const MAX_STASH_IMAGE_DATA_URL_CHARS = 1_300_000;
export const MAX_COMPRESSIBLE_SOURCE_BYTES = 50 * 1024 * 1024;

export function isHeicImageFile(file: { name: string; type: string }): boolean {
  return /^image\/hei(?:c|f)$/i.test(file.type) || /\.(?:heic|heif)$/i.test(file.name);
}
export const readFileAsDataUrl = (_file: Blob): Promise<string> => unavailable();
export function dataUrlToFile(_dataUrl: string, _name: string, _mimeType: string): File {
  throw new Error("Image handling is unavailable in the offline preview.");
}
export const encodeCanvas = (..._args: unknown[]): Promise<never> => unavailable();
export const readComposerImageThumbnail = (_file: File): string | null | undefined => undefined;
export const createComposerImageThumbnail = (..._args: unknown[]): Promise<never> => unavailable();
export const inheritComposerImageThumbnail = async (
  _source: File,
  _target: File,
): Promise<void> => {};
export const compressImageForStash = (..._args: unknown[]): Promise<never> => unavailable();
export const compressImageToByteLimit = (..._args: unknown[]): Promise<never> => unavailable();
export const prepareImageForAttachment = (..._args: unknown[]): Promise<never> => unavailable();
