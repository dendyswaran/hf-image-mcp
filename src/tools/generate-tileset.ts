import { z } from "zod";
import { getHFClient } from "../hf-client.js";
import {
  blobToBuffer,
  bufferToBase64Png,
  buildTilesetPrompt,
  sliceGrid,
  compositeGrid,
  saveBufferToFile,
} from "../utils.js";

export const generateTilesetSchema = z.object({
  prompt: z
    .string()
    .describe(
      "Description of the tileset (e.g., 'grass and dirt terrain tiles for a top-down RPG')"
    ),
  cols: z
    .number()
    .min(2)
    .max(8)
    .default(4)
    .describe("Number of tile columns in the tileset grid"),
  rows: z
    .number()
    .min(2)
    .max(8)
    .default(4)
    .describe("Number of tile rows in the tileset grid"),
  tileSize: z
    .number()
    .min(16)
    .max(128)
    .default(32)
    .describe("Size of each individual tile in pixels (square)"),
  style: z
    .enum(["pixel-art", "flat", "hand-drawn", "isometric"])
    .default("pixel-art")
    .describe("Visual style of the tileset"),
  negativePrompt: z
    .string()
    .optional()
    .describe("Things to avoid in the generation"),
  outputDir: z
    .string()
    .describe("Directory path to save the generated PNG file"),
  fileName: z
    .string()
    .default("tileset")
    .describe("File name for the output PNG (without extension)"),
});

export type GenerateTilesetInput = z.infer<typeof generateTilesetSchema>;

export async function generateTileset(
  input: GenerateTilesetInput
): Promise<string> {
  const client = getHFClient();

  const fullPrompt = buildTilesetPrompt(input.prompt, input.style);
  const defaultNegative =
    "blurry, low quality, watermark, text, 3D render, photo-realistic";

  // Generate at a size that gives good detail for slicing
  const genWidth = input.cols * input.tileSize * 2;
  const genHeight = input.rows * input.tileSize * 2;

  // Clamp to max 1024
  const width = Math.min(genWidth, 1024);
  const height = Math.min(genHeight, 1024);

  const blob = await client.generateImage({
    prompt: fullPrompt,
    negativePrompt: input.negativePrompt || defaultNegative,
    width,
    height,
  });

  const buffer = await blobToBuffer(blob);

  // Slice the generated image into a grid
  const tiles = await sliceGrid(buffer, input.cols, input.rows);

  // Recompose into a clean tileset at the exact requested tile size
  const finalTileset = await compositeGrid(
    tiles,
    input.cols,
    input.rows,
    input.tileSize,
    input.tileSize
  );

  const base64 = await bufferToBase64Png(finalTileset);
  return saveBufferToFile(base64, input.outputDir, input.fileName);
}
