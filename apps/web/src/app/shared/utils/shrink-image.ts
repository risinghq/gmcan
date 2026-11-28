export type ImageFormat = "webp" | "png";

export interface Decoded {
  width: number;
  height: number;
  source: CanvasImageSource;
}

export interface ImageCodec {
  decode(file: File): Promise<Decoded>;
  encode(image: Decoded, width: number, height: number, type: string): Promise<Blob>;
}

/** The longest edge any public page shows an uploaded image at, on a 2x screen. */
export const MAX_EDGE = 1600;
/** Below this size an image that already fits is kept as uploaded. */
export const KEEP_BYTES = 300 * 1024;

const TYPES: Record<ImageFormat, string> = { webp: "image/webp", png: "image/png" };

const canvasCodec: ImageCodec = {
  async decode(file) {
    const bitmap = await createImageBitmap(file);
    return { width: bitmap.width, height: bitmap.height, source: bitmap };
  },
  async encode(image, width, height, type) {
    const canvas = new OffscreenCanvas(width, height);
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Canvas 2D is unavailable");
    context.drawImage(image.source, 0, 0, width, height);
    return canvas.convertToBlob({ type, quality: 0.82 });
  },
};

/** The size that fits within maxEdge on both sides, keeping the aspect ratio. */
export function fitWithin(width: number, height: number, maxEdge: number): { width: number; height: number } {
  const scale = Math.min(1, maxEdge / Math.max(width, height));
  return { width: Math.round(width * scale), height: Math.round(height * scale) };
}

/**
 * Re-encodes a raster image so it fits MAX_EDGE, in the given format. A vector image, one the
 * browser cannot decode, or one that already fits and is small is returned unchanged, and so is a
 * re-encode that would come out larger.
 */
export async function shrinkImage(file: File, format: ImageFormat, codec: ImageCodec = canvasCodec): Promise<File> {
  if (file.type === "image/svg+xml") return file;

  const image = await codec.decode(file).catch(() => null);
  if (!image) return file;
  const size = fitWithin(image.width, image.height, MAX_EDGE);
  const resized = size.width !== image.width;
  if (!resized && file.size <= KEEP_BYTES) return file;

  const type = TYPES[format];
  const blob = await codec.encode(image, size.width, size.height, type);
  if (!resized && blob.size >= file.size) return file;

  const name = `${file.name.replace(/\.[^.]*$/, "")}.${format}`;
  return new File([blob], name, { type });
}
