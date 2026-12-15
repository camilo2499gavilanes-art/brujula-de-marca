// Llamada a la API de Anthropic con la clave de la persona, directo desde el navegador (SDK oficial).
// El SDK se carga solo al primer pedido, en un fragmento aparte.
import { IA } from '../../data';
import { modeloPorId, type IdModelo } from '../../engine/ia';

export type ErrorIA = 'clave' | 'permiso' | 'saldo' | 'limite' | 'saturado' | 'red' | 'rechazo' | 'vacio' | 'cancelado' | 'otro';
export type ResultadoIA = { ok: true; texto: string; modelo: string } | { ok: false; error: ErrorIA };

/** La respuesta llega como JSON con esta forma (salida estructurada). */
export const ESQUEMA_RESPUESTA = {
  type: 'object',
  properties: { opciones: { type: 'array', items: { type: 'string' } } },
  required: ['opciones'],
  additionalProperties: false,
} as const;

export interface PedidoAPI { clave: string; modelo: IdModelo; sistema: string; usuario: string; signal?: AbortSignal }

export async function pedirAClaude(p: PedidoAPI): Promise<ResultadoIA> {
  let Anthropic: SDK;
  // El SDK no va en la precarga sin conexión: si nunca se descargó y no hay red, el import falla.
  try { Anthropic = (await import('@anthropic-ai/sdk')).default; } catch { return { ok: false, error: p.signal?.aborted ? 'cancelado' : 'red' }; }
  const m = modeloPorId(p.modelo);
  const cliente = new Anthropic({ apiKey: p.clave, dangerouslyAllowBrowser: true, maxRetries: 1 });
  try {
    const r = await cliente.beta.messages.create({
      model: m.modelo,
      max_tokens: IA.maxTokens,
      system: p.sistema,
      messages: [{ role: 'user', content: p.usuario }],
      output_config: { effort: IA.esfuerzo as 'medium', format: { type: 'json_schema', schema: { ...ESQUEMA_RESPUESTA } } },
      // Si el modelo declina el pedido, la API lo pasa a otro modelo dentro de la misma llamada.
      ...(m.respaldoAutomatico ? { betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default' as const } : {}),
    }, { signal: p.signal });
    if (r.stop_reason === 'refusal') return { ok: false, error: 'rechazo' };
    const texto = r.content.flatMap((b) => (b.type === 'text' ? [b.text] : [])).join('\n').trim();
    return texto ? { ok: true, texto, modelo: r.model } : { ok: false, error: 'vacio' };
  } catch (e) {
    return { ok: false, error: tipoDeError(e, Anthropic) };
  }
}

type SDK = typeof import('@anthropic-ai/sdk').default;

/** Clasifica el error por la clase del SDK (nunca por el texto del mensaje). */
export function tipoDeError(e: unknown, A: SDK): ErrorIA {
  if (e instanceof A.APIUserAbortError) return 'cancelado';
  if (e instanceof A.AuthenticationError) return 'clave';
  if (e instanceof A.PermissionDeniedError) return 'permiso';
  if (e instanceof A.PaymentRequiredError) return 'saldo';
  if (e instanceof A.RateLimitError) return 'limite';
  if (e instanceof A.InternalServerError) return 'saturado';
  if (e instanceof A.APIConnectionError) return 'red';
  return 'otro';
}
