export async function decodeImagePreview(
  _src: string,
  _heif: boolean,
  _signal: AbortSignal,
  _allowLargeFile = false,
): Promise<Blob> {
  throw new Error("Image decoding is unavailable in the offline preview.");
}
