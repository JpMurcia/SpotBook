import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

const GRAPH_API_VERSION = 'v23.0';

export interface WhatsappTemplateParams {
  telefono: string;
  nombreCancha: string;
  fecha: string;
  horaInicio: string;
}

export interface WhatsappSendResult {
  messageId: string;
}

// Ver contracts/meta-cloud-api.md — solo los campos que este cliente usa.
interface WhatsappCloudApiResponseBody {
  messages?: { id: string }[];
  error?: { message?: string; code?: number };
}

export class WhatsappCloudApiError extends Error {
  constructor(
    message: string,
    readonly httpStatus?: number,
    readonly metaErrorCode?: number,
  ) {
    super(message);
    this.name = 'WhatsappCloudApiError';
  }
}

@Injectable()
export class WhatsappCloudApiClient {
  constructor(private readonly config: ConfigService) {}

  async enviarNotificacionReserva(params: WhatsappTemplateParams): Promise<WhatsappSendResult> {
    const phoneNumberId = this.config.get<string>('WHATSAPP_META_PHONE_NUMBER_ID');
    const accessToken = this.config.get<string>('WHATSAPP_META_ACCESS_TOKEN');
    const templateName = this.config.get<string>('WHATSAPP_META_TEMPLATE_NAME');
    const templateLang = this.config.get<string>('WHATSAPP_META_TEMPLATE_LANG') ?? 'es';

    if (!phoneNumberId || !accessToken || !templateName) {
      throw new WhatsappCloudApiError(
        'Configuración de WhatsApp Cloud API incompleta (WHATSAPP_META_PHONE_NUMBER_ID / WHATSAPP_META_ACCESS_TOKEN / WHATSAPP_META_TEMPLATE_NAME)',
      );
    }

    const telefono = params.telefono.replace(/[^\d]/g, '');

    const response = await fetch(
      `https://graph.facebook.com/${GRAPH_API_VERSION}/${phoneNumberId}/messages`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          messaging_product: 'whatsapp',
          recipient_type: 'individual',
          to: telefono,
          type: 'template',
          template: {
            name: templateName,
            language: { code: templateLang },
            components: [
              {
                type: 'body',
                parameters: [
                  { type: 'text', text: params.nombreCancha },
                  { type: 'text', text: params.fecha },
                  { type: 'text', text: params.horaInicio },
                ],
              },
            ],
          },
        }),
      },
    );

    const body = (await response.json().catch(() => null)) as WhatsappCloudApiResponseBody | null;

    if (!response.ok) {
      throw new WhatsappCloudApiError(
        body?.error?.message ?? `Meta Cloud API respondió ${response.status}`,
        response.status,
        body?.error?.code,
      );
    }

    const messageId = body?.messages?.[0]?.id;
    if (!messageId) {
      throw new WhatsappCloudApiError('Meta Cloud API no devolvió un message id', response.status);
    }

    return { messageId };
  }
}
