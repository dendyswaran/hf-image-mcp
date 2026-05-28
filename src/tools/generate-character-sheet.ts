import { z } from "zod";
import { getHFClient } from "../hf-client.js";
import {
  blobToBuffer,
  bufferToBase64Png,
  buildCharacterSheetPrompt,
  saveBufferToFile,
} from "../utils.js";

export const generateCharacterSheetSchema = z.object({
  prompt: z
    .string()
    .describe(
      "Description of the character (e.g., 'a female warrior with red hair and plate armor')"
    ),
  frames: z
    .number()
    .min(2)
    .max(8)
    .default(4)
    .describe("Number of frames/poses to generate in the sheet"),
  frameWidth: z
    .number()
    .min(32)
    .max(256)
    .default(64)
    .describe("Width of each frame in pixels"),
  frameHeight: z
    .number()
    .min(32)
    .max(256)
    .default(64)
    .describe("Height of each frame in pixels"),
  style: z
    .enum(["pixel-art", "flat", "hand-drawn", "isometric"])
    .default("pixel-art")
    .describe("Visual style of the character"),
  direction: z
    .enum(["side", "front", "back", "all"])
    .default("side")
    .describe("Facing direction of the character in the spritesheet"),
  negativePrompt: z
    .string()
    .optional()
    .describe("Things to avoid in the generation"),
  outputDir: z
    .string()
    .describe("Directory path to save the generated PNG file"),
  fileName: z
    .string()
    .default("character-sheet")
    .describe("File name for the output PNG (without extension)"),
});

export type GenerateCharacterSheetInput = z.infer<
  typeof generateCharacterSheetSchema
>;

export async function generateCharacterSheet(
  input: GenerateCharacterSheetInput
): Promise<string> {
  const client = getHFClient();

  const directionHint =
    input.direction === "all"
      ? "front view, side view, back view"
      : `${input.direction} view`;

  const basePrompt = `${input.prompt}, ${directionHint}, ${input.frames} poses in a row, walking animation spritesheet`;
  const fullPrompt = buildCharacterSheetPrompt(basePrompt, input.style);
  const defaultNegative =
    "blurry, low quality, watermark, text, different characters, inconsistent style";

  // Generate wide image for horizontal spritesheet
  const genWidth = Math.min(input.frames * input.frameWidth * 2, 1024);
  const genHeight = Math.min(input.frameHeight * 2, 512);

  const blob = await client.generateImage({
    prompt: fullPrompt,
    negativePrompt: input.negativePrompt || defaultNegative,
    width: genWidth,
    height: genHeight,
  });

  const buffer = await blobToBuffer(blob);
  const base64 = await bufferToBase64Png(buffer);
  return saveBufferToFile(base64, input.outputDir, input.fileName);
}
