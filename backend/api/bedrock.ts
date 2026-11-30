/** Amazon Bedrock Converse adapter. Credentials come from the Lambda execution role; nothing is read from the request. */
import { BedrockRuntimeClient, ConverseCommand } from '@aws-sdk/client-bedrock-runtime';
import type { ArchivistLLM, LLMInput, LLMOutput } from '@/lib/archivist/contract';
import { SYSTEM_PROMPT, buildUserMessage } from '@/lib/archivist/prompt';

export class BedrockLLM implements ArchivistLLM {
  private client: BedrockRuntimeClient;
  constructor(private readonly modelId: string, region: string) {
    this.client = new BedrockRuntimeClient({ region });
  }
  async complete(input: LLMInput): Promise<LLMOutput> {
    const r = await this.client.send(
      new ConverseCommand({
        modelId: this.modelId,
        system: [{ text: SYSTEM_PROMPT }],
        messages: [{ role: 'user', content: [{ text: buildUserMessage(input) }] }],
        // No temperature: this model rejects it ("temperature is deprecated for this model", found by a live call on 2026-11-30).
        inferenceConfig: { maxTokens: 600 },
      }),
      { abortSignal: AbortSignal.timeout(20_000) },
    );
    const text = r.output?.message?.content?.map((c) => c.text ?? '').join('') ?? '';
    return { text, tokens: r.usage?.totalTokens ?? 0 };
  }
}
