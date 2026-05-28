/**
 * Test script for HF Game Asset MCP Server
 * 
 * Calls each tool function directly (bypasses MCP transport) to verify
 * that the HuggingFace API integration works correctly.
 * 
 * Usage: npx tsx test.ts
 * 
 * Requires .env to be configured with HF_API_TOKEN and HF_ENDPOINT_URL.
 */

import { readFileSync } from "fs";
import { join } from "path";
import { generateSprite } from "./src/tools/generate-sprite.js";
import { generateTileset } from "./src/tools/generate-tileset.js";
import { generateCharacterSheet } from "./src/tools/generate-character-sheet.js";
import { removeBackground } from "./src/tools/remove-background.js";

// Load .env manually
const envPath = join(import.meta.dirname!, ".env");
try {
  const envContent = readFileSync(envPath, "utf-8");
  for (const line of envContent.split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIndex = trimmed.indexOf("=");
    if (eqIndex === -1) continue;
    const key = trimmed.slice(0, eqIndex).trim();
    const value = trimmed.slice(eqIndex + 1).trim();
    if (!process.env[key]) {
      process.env[key] = value;
    }
  }
} catch {
  console.error("⚠ No .env file found. Make sure env vars are set.");
}

const OUTPUT_DIR = join(import.meta.dirname!, "test-output");

function logSaved(filePath: string) {
  console.log(`  ✓ Saved: ${filePath}`);
}

async function testGenerateSprite() {
  console.log("\n━━━ Test: generate_sprite ━━━");
  console.log("  Generating a pixel-art knight sprite...");

  const filePath = await generateSprite({
    prompt: "a medieval knight with sword and shield",
    width: 256,
    height: 256,
    style: "pixel-art",
    outputDir: OUTPUT_DIR,
    fileName: "sprite-knight",
  });

  logSaved(filePath);
  console.log("  ✓ PASSED");
}

async function testGenerateTileset() {
  console.log("\n━━━ Test: generate_tileset ━━━");
  console.log("  Generating a grass/dirt terrain tileset...");

  const filePath = await generateTileset({
    prompt: "grass and dirt terrain tiles for a top-down RPG",
    cols: 4,
    rows: 4,
    tileSize: 32,
    style: "pixel-art",
    outputDir: OUTPUT_DIR,
    fileName: "tileset-terrain",
  });

  logSaved(filePath);
  console.log("  ✓ PASSED");
}

async function testGenerateCharacterSheet() {
  console.log("\n━━━ Test: generate_character_sheet ━━━");
  console.log("  Generating a warrior character spritesheet...");

  const filePath = await generateCharacterSheet({
    prompt: "a female warrior with red hair and plate armor",
    frames: 4,
    frameWidth: 64,
    frameHeight: 64,
    style: "pixel-art",
    direction: "side",
    outputDir: OUTPUT_DIR,
    fileName: "character-sheet-warrior",
  });

  logSaved(filePath);
  console.log("  ✓ PASSED");
}

async function testRemoveBackground() {
  console.log("\n━━━ Test: remove_background ━━━");

  // First generate a sprite, then remove its background
  const spritePath = join(OUTPUT_DIR, "sprite-knight.png");
  let imageBase64: string;

  try {
    const existing = readFileSync(spritePath);
    imageBase64 = existing.toString("base64");
    console.log("  Using previously generated sprite...");
  } catch {
    console.log("  Generating a sprite first...");
    const path = await generateSprite({
      prompt: "a red mushroom game item on white background",
      width: 256,
      height: 256,
      style: "pixel-art",
      outputDir: OUTPUT_DIR,
      fileName: "sprite-temp",
    });
    const existing = readFileSync(path);
    imageBase64 = existing.toString("base64");
  }

  console.log("  Removing background...");
  const filePath = await removeBackground({
    imageBase64,
    threshold: 240,
    edgeSmooth: 1,
    outputDir: OUTPUT_DIR,
    fileName: "sprite-no-bg",
  });

  logSaved(filePath);
  console.log("  ✓ PASSED");
}

// Run all tests
async function main() {
  console.log("╔══════════════════════════════════════════╗");
  console.log("║  HF Game Asset MCP — Integration Tests  ║");
  console.log("╚══════════════════════════════════════════╝");
  console.log(`\nEndpoint: ${process.env.HF_ENDPOINT_URL}`);
  console.log(`Output dir: ${OUTPUT_DIR}\n`);

  const tests = [
    { name: "generate_sprite", fn: testGenerateSprite },
    { name: "generate_tileset", fn: testGenerateTileset },
    { name: "generate_character_sheet", fn: testGenerateCharacterSheet },
    { name: "remove_background", fn: testRemoveBackground },
  ];

  let passed = 0;
  let failed = 0;

  for (const test of tests) {
    try {
      await test.fn();
      passed++;
    } catch (error) {
      failed++;
      const msg = error instanceof Error ? error.message : String(error);
      console.error(`  ✗ FAILED: ${msg}`);
    }
  }

  console.log("\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
  console.log(`Results: ${passed} passed, ${failed} failed, ${tests.length} total`);

  if (failed > 0) {
    process.exit(1);
  }
}

main();
