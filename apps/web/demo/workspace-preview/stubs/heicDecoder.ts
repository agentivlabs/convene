export function loadHeicDecoder(): Promise<never> {
  return Promise.reject(new Error("HEIC decoding is unavailable in the offline preview."));
}
