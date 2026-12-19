import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createOpenAICompatible } from '@ai-sdk/openai-compatible';
import { resolveAiConfig } from './ai-provider.config';

@Injectable()
export class AiSdkService {
  private readonly logger = new Logger(AiSdkService.name);
  private readonly model: ReturnType<
    ReturnType<typeof createOpenAICompatible>['chatModel']
  >;

  private readonly temperature: number | undefined;

  constructor(config: ConfigService) {
    const settings = resolveAiConfig((key) => config.get<string>(key));

    const provider = createOpenAICompatible({
      name: settings.provider,
      baseURL: settings.baseURL,
      apiKey: settings.apiKey,
      headers: settings.headers,
    });

    this.model = provider.chatModel(settings.model);
    this.temperature = settings.temperature;
    this.logger.log(
      `AI SDK provider ready (${settings.provider}, model: ${settings.model})`,
    );
  }

  getModel() {
    return this.model;
  }

  getTemperature() {
    return this.temperature;
  }
}
