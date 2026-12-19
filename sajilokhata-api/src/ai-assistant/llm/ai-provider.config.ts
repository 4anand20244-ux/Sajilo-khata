/**
 * Picks the AI provider from environment variables. All of these speak the
 * OpenAI chat API, so switching provider only needs a change in .env.
 */
const BASE_URLS = {
  huggingface: 'https://router.huggingface.co/v1',
  openrouter: 'https://openrouter.ai/api/v1',
  deepseek: 'https://api.deepseek.com/v1',
  openai: 'https://api.openai.com/v1',
  azure: '', // built from AZURE_OPENAI_RESOURCE, or set AI_BASE_URL
};

const DEFAULT_MODELS: Partial<Record<keyof typeof BASE_URLS, string>> = {
  huggingface: 'meta-llama/Llama-3.3-70B-Instruct',
};

export type AiProviderName = keyof typeof BASE_URLS;

export interface AiProviderConfig {
  provider: AiProviderName;
  apiKey: string;
  model: string;
  baseURL: string;
  headers?: Record<string, string>;
  /** undefined = do not send it (some models reject the parameter) */
  temperature: number | undefined;
}

export function resolveAiConfig(
  get: (key: string) => string | undefined,
): AiProviderConfig {
  const read = (key: string) => get(key)?.trim() || undefined;

  let name = (read('AI_PROVIDER') ?? 'huggingface').toLowerCase();
  if (name === 'hf') name = 'huggingface';
  if (name === 'azureopenai' || name === 'azure-openai') name = 'azure';
  if (!Object.prototype.hasOwnProperty.call(BASE_URLS, name)) {
    throw new Error(
      `Unknown AI_PROVIDER "${name}". Use one of: ${Object.keys(BASE_URLS).join(', ')}`,
    );
  }
  const provider = name as AiProviderName;
  const isHf = provider === 'huggingface';

  // HF_TOKEN / HF_MODEL keep existing deployments working unchanged.
  const apiKey = read('AI_API_KEY') ?? (isHf ? read('HF_TOKEN') : undefined);
  if (!apiKey) throw new Error(`Set AI_API_KEY for AI_PROVIDER=${provider}`);

  const model =
    read('AI_MODEL') ??
    (isHf ? read('HF_MODEL') : undefined) ??
    DEFAULT_MODELS[provider];
  if (!model) throw new Error(`Set AI_MODEL for AI_PROVIDER=${provider}`);

  let baseURL = read('AI_BASE_URL') ?? BASE_URLS[provider];
  if (!baseURL && provider === 'azure') {
    const resource = read('AZURE_OPENAI_RESOURCE');
    if (resource) baseURL = `https://${resource}.openai.azure.com/openai/v1`;
  }
  if (!baseURL) {
    throw new Error('Set AZURE_OPENAI_RESOURCE or AI_BASE_URL for Azure OpenAI');
  }

  const rawTemperature = read('AI_TEMPERATURE') ?? '0.3';
  const temperature =
    rawTemperature.toLowerCase() === 'none' ? undefined : Number(rawTemperature);
  if (temperature !== undefined && Number.isNaN(temperature)) {
    throw new Error('AI_TEMPERATURE must be a number or "none"');
  }

  return {
    provider,
    apiKey,
    model,
    baseURL: baseURL.replace(/\/+$/, ''),
    headers: provider === 'azure' ? { 'api-key': apiKey } : undefined,
    temperature,
  };
}
