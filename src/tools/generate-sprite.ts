import { z } from "zod";
import { getHFClient } from "../hf-client.js";
import {
  blobToBuffer,
  bufferToBase64Png,
  buildSpritePrompt,
  saveBufferToFile,
} from "../utils.js";

export const generateSpriteSchema = z.object({
  prompt: z
    .string()
    .describe(
      "Description of the sprite to generate (e.g., 'a medieval knight with sword and shield')"
    ),
  width: z
    .number()
    .min(64)
    .max(1024)
    .default(512)
    .describe("Width of the sprite in pixels"),
  height: z
    .number()
    .min(64)
    .max(1024)
    .default(512)
    .describe("Height of the sprite in pixels"),
  style: z
    .enum(["pixel-art", "flat", "hand-drawn", "isometric"])
    .default("pixel-art")
    .describe("Visual style of the sprite"),
  negativePrompt: z
    .string()
    .optional()
    .describe("Things to avoid in the generation"),
  outputDir: z
    .string()
    .describe("Directory path to save the generated PNG file"),
  fileName: z
    .string()
    .default("sprite")
    .describe("File name for the output PNG (without extension)"),
});

export type GenerateSpriteInput = z.infer<typeof generateSpriteSchema>;

export async function generateSprite(
  input: GenerateSpriteInput
): Promise<string> {
  const client = getHFClient();

  const fullPrompt = buildSpritePrompt(input.prompt, input.style);
  const defaultNegative =
    "blurry, low quality, watermark, text, multiple characters, background clutter";

  const blob = await client.generateImage({
    prompt: fullPrompt,
    negativePrompt: input.negativePrompt || defaultNegative,
    width: input.width,
    height: input.height,
  });

  const buffer = await blobToBuffer(blob);
  const base64 = await bufferToBase64Png(buffer);
  return saveBufferToFile(base64, input.outputDir, input.fileName);
}
