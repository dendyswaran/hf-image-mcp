import { HfInference } from "@huggingface/inference";

export interface GenerateImageOptions {
  prompt: string;
  negativePrompt?: string;
  width?: number;
  height?: number;
  numInferenceSteps?: number;
  guidanceScale?: number;
}

export class HFClient {
  private client: HfInference;
  private modelId: string;
  private isEndpointUrl: boolean;
  private bgRemovalModel?: string;

  constructor() {
    const token = process.env.HF_API_TOKEN;
    if (!token) {
      throw new Error("HF_API_TOKEN environment variable is required");
    }

    this.modelId = process.env.HF_ENDPOINT_URL || "";
    if (!this.modelId) {
      throw new Error("HF_ENDPOINT_URL environment variable is required");
    }

    // Detect if it's a full URL (dedicated endpoint) or a model ID (serverless)
    this.isEndpointUrl = this.modelId.startsWith("http");

    this.bgRemovalModel = process.env.HF_BG_REMOVAL_ENDPOINT_URL;
    this.client = new HfInference(token);
  }

  async generateImage(options: GenerateImageOptions): Promise<Blob> {
    const {
      prompt,
      negativePrompt,
      width = 512,
      height = 512,
      numInferenceSteps = 30,
      guidanceScale = 7.5,
    } = options;

    const params: Record<string, unknown> = {
      inputs: prompt,
      parameters: {
        negative_prompt: negativePrompt,
        width,
        height,
        num_inference_steps: numInferenceSteps,
        guidance_scale: guidanceScale,
      },
    };

    if (this.isEndpointUrl) {
      params.endpointUrl = this.modelId;
    } else {
      params.model = this.modelId;
    }

    const response: any = await this.client.textToImage(params as any);

    // v4 returns Blob directly
    if (response instanceof Blob) {
      return response;
    }
    // Fallback: wrap string response as blob
    return new Blob([response]);
  }

  async removeBackground(imageBuffer: Buffer): Promise<Blob> {
    const model = this.bgRemovalModel || "briaai/RMBG-1.4";

    const response = await this.client.imageSegmentation({
      model,
      inputs: new Blob([new Uint8Array(imageBuffer)]),
    } as any);

    // imageSegmentation returns an array of segments with masks
    // Return the largest segment (typically the foreground)
    if (response && response.length > 0) {
      return response[0].mask as unknown as Blob;
    }

    throw new Error("Background removal returned no segments");
  }
}

let clientInstance: HFClient | null = null;

export function getHFClient(): HFClient {
  if (!clientInstance) {
    clientInstance = new HFClient();
  }
  return clientInstance;
}
