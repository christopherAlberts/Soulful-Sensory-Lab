import sharp from 'sharp';

export const PROFILE_IMAGE_OUTPUT_MAX_BYTES = 2 * 1024 * 1024;

/**
 * Decode, apply EXIF rotation, optionally flatten alpha, resize, and JPEG-encode until <= maxBytes.
 */
export async function normalizeProfileImageJpeg(
  input: Buffer,
  maxBytes: number = PROFILE_IMAGE_OUTPUT_MAX_BYTES
): Promise<Buffer> {
  const meta = await sharp(input).metadata();
  let maxEdge = 2048;
  let quality = 88;

  const encode = async (edge: number, q: number): Promise<Buffer> => {
    let pipeline = sharp(input).rotate();
    if (meta.hasAlpha) {
      pipeline = pipeline.flatten({ background: { r: 255, g: 255, b: 255 } });
    }
    return pipeline
      .resize(edge, edge, { fit: 'inside', withoutEnlargement: true })
      .jpeg({ quality: q, mozjpeg: true, chromaSubsampling: '4:2:0' })
      .toBuffer();
  };

  for (let i = 0; i < 28; i++) {
    const buf = await encode(maxEdge, quality);
    if (buf.length <= maxBytes) return buf;
    if (quality > 52) {
      quality -= 6;
    } else {
      maxEdge = Math.max(400, Math.floor(maxEdge * 0.82));
    }
  }

  let fallback = await encode(400, 42);
  if (fallback.length <= maxBytes) return fallback;

  let p = sharp(input).rotate();
  if (meta.hasAlpha) {
    p = p.flatten({ background: { r: 255, g: 255, b: 255 } });
  }
  return p.resize(256, 256, { fit: 'cover' }).jpeg({ quality: 30, mozjpeg: true }).toBuffer();
}
