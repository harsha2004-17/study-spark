import { ChatRequest, ChatResponse, ChatError } from '../types/chat';

// Retrieve project configuration.
const PROJECT_ID = (import.meta.env.VITE_PROJECT_ID as string) || 'quizforge';
const TIMEOUT_MS = 30000; // 30 seconds timeout as requested

export class RAGService {
  /**
   * Sends user message to the secure Netlify serverless function proxy.
   * 
   * @param {ChatRequest} request The payload containing message and session ID.
   * @returns {Promise<ChatResponse>} The normalized chatbot response payload.
   */
  static async sendMessage(request: ChatRequest): Promise<ChatResponse> {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), TIMEOUT_MS);

    try {
      const response = await fetch('/.netlify/functions/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          project_id: PROJECT_ID,
          message: request.message.trim(),
          session_id: request.sessionId,
        }),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        let code: ChatError['code'] = 'UNKNOWN';
        if (response.status === 401 || response.status === 403) {
          code = 'UNAUTHORIZED';
        } else if (response.status === 429) {
          code = 'RATE_LIMITED';
        } else if (response.status >= 500 && response.status <= 504) {
          code = 'SERVER_UNAVAILABLE';
        }
        throw {
          message: 'Unable to contact QuizForge AI.',
          code,
          httpStatus: response.status,
        } as ChatError;
      }

      const data = await response.json();

      if (data && data.success === false) {
        throw {
          message: data.message || 'API response success is false',
          code: 'UNKNOWN',
        } as ChatError;
      }

      // Map backend sources (which could be string[], SourceChunk objects, or standard ChatSource objects)
      // Normalize to the ChatSource[] expected by the frontend
      const normalizedSources = (data.sources || []).map((src: any, index: number) => {
        if (typeof src === 'string') {
          return {
            id: `src-${index}-${Date.now()}`,
            title: src,
            document: src,
          };
        }
        
        const metadata = src.metadata || {};
        const title = src.title || metadata.title || src.document || metadata.document || 'Source';
        
        return {
          id: src.id || metadata.id || `src-${index}-${Date.now()}`,
          title: title,
          url: src.url || metadata.url || '',
          content: src.content || '',
          document: src.document || metadata.document || title,
          score: src.score !== undefined ? src.score : (metadata.score !== undefined ? metadata.score : null),
          page: src.page || metadata.page || null,
          chunk: src.chunk || metadata.chunk || null,
        };
      });

      return {
        answer: data.answer || '',
        sessionId: request.sessionId,
        sources: normalizedSources,
        citations: data.citations || [],
      };
    } catch (error: any) {
      clearTimeout(timeoutId);

      // Check if it's already a normalized ChatError
      if (error && error.code) {
        throw error;
      }

      if (error.name === 'AbortError') {
        throw {
          message: 'QuizForge AI is taking longer than expected. Please try again.',
          code: 'TIMEOUT',
          httpStatus: 408,
        } as ChatError;
      }

      if (error instanceof TypeError) {
        throw {
          message: "Couldn't reach QuizForge AI. Please check your internet connection.",
          code: 'NETWORK_ERROR',
        } as ChatError;
      }

      throw {
        message: error.message || 'Unknown network or API error',
        code: 'UNKNOWN',
      } as ChatError;
    }
  }
}
