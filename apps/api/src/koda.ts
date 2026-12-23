import {
  BedrockRuntimeClient,
  ConverseStreamCommand,
  InvokeModelCommand,
  type Message,
} from "@aws-sdk/client-bedrock-runtime";

export type KodaChatMessage = {
  role: "user" | "assistant";
  content: string;
};

export class KodaBedrockService {
  private readonly client: BedrockRuntimeClient;
  private readonly textModelId: string;
  private readonly imageModelId?: string;

  constructor(options?: { region?: string; textModelId?: string; imageModelId?: string }) {
    this.client = new BedrockRuntimeClient({
      region: options?.region ?? process.env.AWS_REGION ?? "us-east-2",
      maxAttempts: 5,
      retryMode: "adaptive",
    });
    this.textModelId =
      options?.textModelId ??
      process.env.KODA_TEXT_MODEL_ID ??
      "us.amazon.nova-micro-v1:0";
    this.imageModelId =
      options?.imageModelId ??
      process.env.KODA_IMAGE_MODEL_ID;
  }

  async *streamChat(messages: KodaChatMessage[]) {
    const bedrockMessages: Message[] = messages.map((message) => ({
      role: message.role,
      content: [{ text: message.content }],
    }));

    const response = await this.client.send(
      new ConverseStreamCommand({
        modelId: this.textModelId,
        system: [{
          text: "You are Kodă Dragon AI. Be helpful and accurate. Never claim a capability you do not have.",
        }],
        messages: bedrockMessages,
        inferenceConfig: {
          maxTokens: 1024,
          temperature: 0.7,
        },
      }),
    );

    if (!response.stream) return;
    for await (const event of response.stream) {
      const text = event.contentBlockDelta?.delta?.text;
      if (text) yield text;
    }
  }

  async generateImage(prompt: string, inputImageBase64?: string) {
    if (!this.imageModelId) {
      throw new Error(
        "No image model is configured. Set KODA_IMAGE_MODEL_ID to a Bedrock image model enabled in your project.",
      );
    }

    const body: Record<string, unknown> = {
      prompt,
      output_format: "png",
    };
    if (inputImageBase64) body.image = inputImageBase64;

    const response = await this.client.send(
      new InvokeModelCommand({
        modelId: this.imageModelId,
        contentType: "application/json",
        accept: "application/json",
        body: new TextEncoder().encode(JSON.stringify(body)),
      }),
    );

    const payload = JSON.parse(new TextDecoder().decode(response.body)) as {
      images?: string[];
      artifacts?: Array<{ base64?: string }>;
    };
    const image = payload.images?.[0] ?? payload.artifacts?.[0]?.base64;
    if (!image) throw new Error("The image model returned no image");
    return image;
  }
}
