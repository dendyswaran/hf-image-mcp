import sharp from "sharp";
import { writeFileSync, mkdirSync } from "fs";
import { dirname, resolve } from "path";

export async function blobToBuffer(blob: Blob): Promise<Buffer> {
  const arrayBuffer = await blob.arrayBuffer();
  return Buffer.from(arrayBuffer);
}

export async function bufferToBase64Png(buffer: Buffer): Promise<string> {
  const pngBuffer = await sharp(buffer).png().toBuffer();
  return pngBuffer.toString("base64");
}

export async function resizeImage(
  buffer: Buffer,
  width: number,
  height: number
): Promise<Buffer> {
  return sharp(buffer).resize(width, height, { fit: "fill" }).png().toBuffer();
}

export async function makeTransparent(buffer: Buffer): Promise<Buffer> {
  // Ensure the image has an alpha channel
  return sharp(buffer).ensureAlpha().png().toBuffer();
}

export async function sliceGrid(
  buffer: Buffer,
  cols: number,
  rows: number
): Promise<Buffer[]> {
  const metadata = await sharp(buffer).metadata();
  const imgWidth = metadata.width!;
  const imgHeight = metadata.height!;
  const tileWidth = Math.floor(imgWidth / cols);
  const tileHeight = Math.floor(imgHeight / rows);

  const tiles: Buffer[] = [];

  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const tile = await sharp(buffer)
        .extract({
          left: col * tileWidth,
          top: row * tileHeight,
          width: tileWidth,
          height: tileHeight,
        })
        .png()
        .toBuffer();
      tiles.push(tile);
    }
  }

  return tiles;
}

export async function compositeGrid(
  tiles: Buffer[],
  cols: number,
  rows: number,
  tileWidth: number,
  tileHeight: number
): Promise<Buffer> {
  const width = cols * tileWidth;
  const height = rows * tileHeight;

  // Resize each tile to exact target dimensions before compositing
  const resizedTiles = await Promise.all(
    tiles.map((tile) =>
      sharp(tile).resize(tileWidth, tileHeight, { fit: "fill" }).png().toBuffer()
    )
  );

  const composites = resizedTiles.map((tile, index) => ({
    input: tile,
    left: (index % cols) * tileWidth,
    top: Math.floor(index / cols) * tileHeight,
  }));

  return sharp({
    create: {
      width,
      height,
      channels: 4,
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    },
  })
    .composite(composites)
    .png()
    .toBuffer();
}

export function saveBufferToFile(base64: string, outputDir: string, fileName: string): string {
  const dir = resolve(outputDir);
  mkdirSync(dir, { recursive: true });
  const name = fileName.endsWith(".png") ? fileName : `${fileName}.png`;
  const filePath = resolve(dir, name);
  const buffer = Buffer.from(base64, "base64");
  writeFileSync(filePath, buffer);
  return filePath;
}

export function buildSpritePrompt(
  basePrompt: string,
  style: string
): string {
  const styleModifiers: Record<string, string> = {
    "pixel-art":
      "pixel art style, 16-bit, retro game sprite, clean pixels, no anti-aliasing",
    flat: "flat design, vector style, clean edges, solid colors, game asset",
    "hand-drawn":
      "hand-drawn style, sketch, illustrated game sprite, ink outlines",
    isometric:
      "isometric perspective, 2.5D, game asset, clean isometric sprite",
  };

  const modifier = styleModifiers[style] || styleModifiers["pixel-art"];
  return `${basePrompt}, ${modifier}, transparent background, game asset, isolated on white background`;
}

export function buildTilesetPrompt(
  basePrompt: string,
  style: string
): string {
  const styleModifiers: Record<string, string> = {
    "pixel-art": "pixel art tileset, 16-bit, retro game tiles, seamless",
    flat: "flat design tileset, vector tiles, clean edges, game tileset",
    "hand-drawn": "hand-drawn tileset, illustrated game tiles, ink style",
    isometric: "isometric tileset, 2.5D tiles, game tileset",
  };

  const modifier = styleModifiers[style] || styleModifiers["pixel-art"];
  return `${basePrompt}, ${modifier}, tileset grid, seamless tiles, top-down view, game asset sheet`;
}

export function buildCharacterSheetPrompt(
  basePrompt: string,
  style: string
): string {
  const styleModifiers: Record<string, string> = {
    "pixel-art":
      "pixel art character spritesheet, 16-bit, retro game character, multiple poses",
    flat: "flat design character sheet, vector character, multiple poses, game character",
    "hand-drawn":
      "hand-drawn character sheet, illustrated character, multiple poses",
    isometric:
      "isometric character spritesheet, 2.5D character, multiple angles",
  };

  const modifier = styleModifiers[style] || styleModifiers["pixel-art"];
  return `${basePrompt}, ${modifier}, character spritesheet, multiple poses and animations, white background, game asset`;
}
