import { z } from "zod";
import sharp from "sharp";
import { readFileSync } from "fs";
import { bufferToBase64Png, saveBufferToFile } from "../utils.js";

export const removeBackgroundSchema = z.object({
  imageBase64: z
    .string()
    .optional()
    .describe("Base64-encoded PNG or JPEG image to remove background from"),
  inputPath: z
    .string()
    .optional()
    .describe("Absolute path to input PNG/JPEG file on disk (alternative to imageBase64)"),
  threshold: z
    .number()
    .min(0)
    .max(255)
    .default(240)
    .describe(
      "Color threshold for background detection (higher = more aggressive removal)"
    ),
  edgeSmooth: z
    .number()
    .min(0)
    .max(5)
    .default(1)
    .describe("Edge smoothing radius in pixels"),
  outputDir: z
    .string()
    .describe("Directory path to save the generated PNG file"),
  fileName: z
    .string()
    .default("no-bg")
    .describe("File name for the output PNG (without extension)"),
});

export type RemoveBackgroundInput = z.infer<typeof removeBackgroundSchema>;

export async function removeBackground(
  input: RemoveBackgroundInput
): Promise<string> {
  let imageBuffer: Buffer;
  if (input.inputPath) {
    imageBuffer = readFileSync(input.inputPath);
  } else if (input.imageBase64) {
    imageBuffer = Buffer.from(input.imageBase64, "base64");
  } else {
    throw new Error("Either inputPath or imageBase64 must be provided");
  }

  // Try HF endpoint first if available
  const bgEndpoint = process.env.HF_BG_REMOVAL_ENDPOINT_URL
    ? (process.env.HF_BG_REMOVAL_ENDPOINT_URL.startsWith('http')
        ? process.env.HF_BG_REMOVAL_ENDPOINT_URL
        : `https://api-inference.huggingface.co/models/${process.env.HF_BG_REMOVAL_ENDPOINT_URL}`)
    : null;
  if (bgEndpoint) {
    try {
      const response = await fetch(bgEndpoint, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${process.env.HF_API_TOKEN}`,
          "Content-Type": "application/octet-stream",
        },
        body: imageBuffer as unknown as BodyInit,
      });

      if (response.ok) {
        const resultBuffer = Buffer.from(await response.arrayBuffer());
        const base64 = await bufferToBase64Png(resultBuffer);
        return saveBufferToFile(base64, input.outputDir, input.fileName);
      }
    } catch {
      // Fall through to local processing
    }
  }

  // Local background removal using sharp
  // Convert to raw RGBA, then set alpha=0 for near-white pixels
  const { data, info } = await sharp(imageBuffer)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const pixels = new Uint8Array(data.buffer);
  const threshold = input.threshold;

  for (let i = 0; i < pixels.length; i += 4) {
    const r = pixels[i];
    const g = pixels[i + 1];
    const b = pixels[i + 2];

    // If pixel is close to white/light gray, make it transparent
    if (r > threshold && g > threshold && b > threshold) {
      pixels[i + 3] = 0; // Set alpha to 0
    }
  }

  // Apply edge smoothing if requested
  let resultBuffer = await sharp(Buffer.from(pixels.buffer), {
    raw: {
      width: info.width,
      height: info.height,
      channels: 4,
    },
  })
    .png()
    .toBuffer();

  if (input.edgeSmooth > 0) {
    resultBuffer = await sharp(resultBuffer)
      .median(input.edgeSmooth * 2 + 1)
      .png()
      .toBuffer();
  }

  const base64 = await bufferToBase64Png(resultBuffer);
  return saveBufferToFile(base64, input.outputDir, input.fileName);
}
