# HF Game Asset MCP Server

A Model Context Protocol (MCP) server that generates 2D game assets and sprites using HuggingFace Inference Endpoints. Provides tools for sprite generation, tileset creation, character spritesheets, and background removal.

## Features

- **generate_sprite** — Generate single sprites (characters, items, props, enemies)
- **generate_tileset** — Generate tileset grids for tile-based games
- **generate_character_sheet** — Generate character spritesheets with multiple poses
- **remove_background** — Remove backgrounds to produce transparent PNGs

## Supported Art Styles

- `pixel-art` — 16-bit retro game sprites
- `flat` — Vector/flat design game assets
- `hand-drawn` — Sketched/illustrated style
- `isometric` — 2.5D isometric perspective

## Prerequisites

- Node.js 18+
- A HuggingFace account with an API token
- A deployed HuggingFace Inference Endpoint (e.g., Stable Diffusion, SDXL)

## Setup

1. **Clone and install dependencies:**

```bash
cd hf-image-mcp
npm install
```

2. **Configure environment variables:**

```bash
cp .env.example .env
```

Edit `.env` with your credentials:

```
HF_API_TOKEN=hf_your_token_here
HF_ENDPOINT_URL=https://your-endpoint.endpoints.huggingface.cloud
HF_BG_REMOVAL_ENDPOINT_URL=  # Optional: separate endpoint for background removal
```

3. **Build the project:**

```bash
npm run build
```

## Usage

### Running the MCP Server

```bash
npm start
```

Or for development with hot-reload:

```bash
npm run dev
```

### MCP Client Configuration

Add this server to your MCP client configuration (e.g., Claude Desktop, Windsurf):

```json
{
  "mcpServers": {
    "hf-game-assets": {
      "command": "node",
      "args": ["path/to/hf-image-mcp/dist/index.js"],
      "env": {
        "HF_API_TOKEN": "hf_your_token_here",
        "HF_ENDPOINT_URL": "https://your-endpoint.endpoints.huggingface.cloud"
      }
    }
  }
}
```

## Tool Details

### generate_sprite

| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| prompt | string | required | Description of the sprite |
| width | number | 512 | Width in pixels (64-1024) |
| height | number | 512 | Height in pixels (64-1024) |
| style | enum | pixel-art | Art style |
| negativePrompt | string | optional | Things to avoid |

### generate_tileset

| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| prompt | string | required | Description of the tileset |
| cols | number | 4 | Grid columns (2-8) |
| rows | number | 4 | Grid rows (2-8) |
| tileSize | number | 32 | Tile size in px (16-128) |
| style | enum | pixel-art | Art style |
| negativePrompt | string | optional | Things to avoid |

### generate_character_sheet

| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| prompt | string | required | Character description |
| frames | number | 4 | Number of poses (2-8) |
| frameWidth | number | 64 | Frame width in px (32-256) |
| frameHeight | number | 64 | Frame height in px (32-256) |
| style | enum | pixel-art | Art style |
| direction | enum | side | Facing direction |
| negativePrompt | string | optional | Things to avoid |

### remove_background

| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| imageBase64 | string | required | Base64-encoded image |
| threshold | number | 240 | Background detection threshold (0-255) |
| edgeSmooth | number | 1 | Edge smoothing radius (0-5) |

## Recommended HuggingFace Models

For best results with game asset generation:

- **SDXL** — Great for detailed sprites and character sheets
- **Stable Diffusion 1.5** — Good for pixel art with LoRA fine-tunes
- **PixelArt Diffusion** — Specialized for pixel art generation

## License

MIT
