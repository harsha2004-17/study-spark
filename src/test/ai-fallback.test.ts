import { describe, it, expect, vi } from 'vitest';
import {
  parseConfiguredModels,
  classifyHttpFailure,
  callAiWithFallback,
  extractJsonFromAiText,
} from '../../supabase/functions/_shared/ai';

describe('Multi-Model AI Fallback Orchestration', () => {
  it('parses comma-separated AI_MODELS preserving priority and removing duplicates', () => {
    const models = parseConfiguredModels({
      AI_MODELS: ' openai/gpt-4o-mini , , openrouter/llama-3.3-70b , openai/gpt-4o-mini , google/gemini-2.0-flash ',
    });
    expect(models).toEqual([
      'openai/gpt-4o-mini',
      'openrouter/llama-3.3-70b',
      'google/gemini-2.0-flash',
    ]);
  });

  it('classifies HTTP errors into retry vs switch-model policies', () => {
    expect(classifyHttpFailure(401)).toEqual({ category: 'auth_error', retrySameModel: false });
    expect(classifyHttpFailure(404)).toEqual({ category: 'model_unavailable', retrySameModel: false });
    expect(classifyHttpFailure(400)).toEqual({ category: 'invalid_request', retrySameModel: false });
    expect(classifyHttpFailure(429)).toEqual({ category: 'rate_limit', retrySameModel: true });
    expect(classifyHttpFailure(503)).toEqual({ category: 'provider_outage', retrySameModel: true });
  });

  it('succeeds on primary model without fallback when healthy', async () => {
    const mockFetch = vi.fn(async () =>
      new Response(
        JSON.stringify({ choices: [{ message: { content: '[{"q":1}]' } }] }),
        { status: 200 }
      )
    ) as unknown as typeof fetch;

    const result = await callAiWithFallback({
      messages: [{ role: 'user', content: 'hi' }],
      envOverride: {
        AI_MODELS: 'openai/gpt-4o-mini,google/gemini-2.0-flash',
        AI_BASE_URL: 'https://gateway.example.com/v1',
        AI_API_KEY: 'test-key',
      },
      fetchImpl: mockFetch,
      validate: (raw) => extractJsonFromAiText<unknown[]>(raw),
    });

    expect(result.actualModel).toBe('openai/gpt-4o-mini');
    expect(result.fallbackUsed).toBe(false);
    expect(result.attemptedModels).toEqual(['openai/gpt-4o-mini']);
    expect(result.attemptCount).toBe(1);
  });

  it('falls back to second model when first model returns 404 or invalid JSON', async () => {
    let call = 0;
    const mockFetch = vi.fn(async (_url: string | URL | Request, init?: RequestInit) => {
      call++;
      const body = JSON.parse(String(init?.body || '{}'));
      if (body.model === 'model-one') {
        return new Response('Not Found', { status: 404 });
      }
      if (body.model === 'model-two') {
        return new Response(
          JSON.stringify({ choices: [{ message: { content: 'not valid json at all' } }] }),
          { status: 200 }
        );
      }
      return new Response(
        JSON.stringify({ choices: [{ message: { content: '{"ok":true}' } }] }),
        { status: 200 }
      );
    }) as unknown as typeof fetch;

    const result = await callAiWithFallback<{ ok: boolean }>({
      messages: [{ role: 'user', content: 'hi' }],
      maxRetriesPerModel: 2,
      envOverride: {
        AI_MODELS: 'model-one,model-two,model-three',
        AI_BASE_URL: 'https://gateway.example.com/v1',
        AI_API_KEY: 'test-key',
      },
      fetchImpl: mockFetch,
      validate: (raw) => extractJsonFromAiText<{ ok: boolean }>(raw),
    });

    expect(call).toBe(3); // No wasted retries on 404 or invalid_json
    expect(result.requestedModel).toBe('model-one');
    expect(result.actualModel).toBe('model-three');
    expect(result.fallbackUsed).toBe(true);
    expect(result.attemptedModels).toEqual(['model-one', 'model-two', 'model-three']);
    expect(result.data).toEqual({ ok: true });
  });

  it('retries 429 rate-limit up to maxRetriesPerModel then switches to next model', async () => {
    const seenModels: string[] = [];
    const mockFetch = vi.fn(async (_url: string | URL | Request, init?: RequestInit) => {
      const body = JSON.parse(String(init?.body || '{}'));
      seenModels.push(body.model);
      if (body.model === 'model-a') {
        return new Response('Rate limited', { status: 429 });
      }
      return new Response(
        JSON.stringify({ choices: [{ message: { content: 'ok' } }] }),
        { status: 200 }
      );
    }) as unknown as typeof fetch;

    const result = await callAiWithFallback({
      messages: [{ role: 'user', content: 'hi' }],
      maxRetriesPerModel: 1,
      envOverride: {
        AI_MODELS: 'model-a,model-b',
        AI_BASE_URL: 'https://gateway.example.com/v1',
        AI_API_KEY: 'test-key',
      },
      fetchImpl: mockFetch,
    });

    expect(seenModels).toEqual(['model-a', 'model-a', 'model-b']);
    expect(result.actualModel).toBe('model-b');
    expect(result.fallbackUsed).toBe(true);
  });

  it('throws AI_NOT_CONFIGURED when no API key or base URL is set', async () => {
    await expect(
      callAiWithFallback({
        messages: [{ role: 'user', content: 'hi' }],
        envOverride: { AI_MODELS: 'openai/gpt-4o-mini', AI_BASE_URL: '', AI_API_KEY: '' },
      })
    ).rejects.toThrow('AI_NOT_CONFIGURED');
  });

  it('throws structured error with attemptedModels when all models fail', async () => {
    const mockFetch = vi.fn(async () =>
      new Response(JSON.stringify({ choices: [{ message: { content: '' } }] }), { status: 200 })
    ) as unknown as typeof fetch;

    await expect(
      callAiWithFallback({
        messages: [{ role: 'user', content: 'hi' }],
        maxRetriesPerModel: 0,
        envOverride: {
          AI_MODELS: 'm1,m2',
          AI_BASE_URL: 'https://gateway.example.com/v1',
          AI_API_KEY: 'test-key',
        },
        fetchImpl: mockFetch,
      })
    ).rejects.toMatchObject({
      failureCategory: 'empty_response',
      attemptedModels: ['m1', 'm2'],
    });
  });
});
