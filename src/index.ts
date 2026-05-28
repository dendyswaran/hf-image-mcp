#!/usr/bin/env node

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  generateSpriteSchema,
  generateSprite,
} from "./tools/generate-sprite.js";
import {
  generateTilesetSchema,
  generateTileset,
} from "./tools/generate-tileset.js";
import {
  generateCharacterSheetSchema,
  generateCharacterSheet,
} from "./tools/generate-character-sheet.js";
import {
  removeBackgroundSchema,
  removeBackground,
} from "./tools/remove-background.js";

const server = new McpServer({
  name: "hf-game-asset-mcp",
  version: "1.0.0",
});

// Tool: generate_sprite
server.tool(
  "generate_sprite",
  "Generate a single 2D game sprite (character, item, prop, enemy) with configurable size and art style. Saves a PNG file to the specified directory and returns the file path.",
  generateSpriteSchema.shape,
  async (input) => {
    try {
      const filePath = await generateSprite(input);
      return {
        content: [
          { type: "text", text: filePath },
        ],
      };
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Unknown error occurred";
      return {
        content: [{ type: "text", text: `Error generating sprite: ${message}` }],
        isError: true,
      };
    }
  }
);

// Tool: generate_tileset
server.tool(
  "generate_tileset",
  "Generate a tileset grid for tile-based 2D games (terrain, walls, floors, decorations). Saves a PNG file to the specified directory and returns the file path.",
  generateTilesetSchema.shape,
  async (input) => {
    try {
      const filePath = await generateTileset(input);
      return {
        content: [
          { type: "text", text: filePath },
        ],
      };
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Unknown error occurred";
      return {
        content: [
          { type: "text", text: `Error generating tileset: ${message}` },
        ],
        isError: true,
      };
    }
  }
);

// Tool: generate_character_sheet
server.tool(
  "generate_character_sheet",
  "Generate a character spritesheet with multiple poses/animation frames for 2D games. Saves a PNG file to the specified directory and returns the file path.",
  generateCharacterSheetSchema.shape,
  async (input) => {
    try {
      const filePath = await generateCharacterSheet(input);
      return {
        content: [
          { type: "text", text: filePath },
        ],
      };
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Unknown error occurred";
      return {
        content: [
          {
            type: "text",
            text: `Error generating character sheet: ${message}`,
          },
        ],
        isError: true,
      };
    }
  }
);

// Tool: remove_background
server.tool(
  "remove_background",
  "Remove the background from a sprite image to produce a transparent PNG. Saves the result to the specified directory and returns the file path.",
  removeBackgroundSchema.shape,
  async (input) => {
    try {
      const filePath = await removeBackground(input);
      return {
        content: [
          { type: "text", text: filePath },
        ],
      };
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Unknown error occurred";
      return {
        content: [
          { type: "text", text: `Error removing background: ${message}` },
        ],
        isError: true,
      };
    }
  }
);

// Start the server
async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error("HF Game Asset MCP server running on stdio");
}

main().catch((error) => {
  console.error("Fatal error:", error);
  process.exit(1);
});
