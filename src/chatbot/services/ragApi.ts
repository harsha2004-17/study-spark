import { ChatRequest, ChatResponse, ChatError } from '../types/chat';

// Retrieve environment variables with secure fallback defaults.
// Note: VITE_* environment variables are embedded in the client browser bundles
// and are visible in network requests and source maps. For production, a backend
// proxy is recommended to secure the X-API-Key.
const BASE_URL = (import.meta.env.VITE_RAG_API_URL as string) || 'https://quizforgerag-production.up.railway.app';
const PROJECT_ID = (import.meta.env.VITE_PROJECT_ID as string) || 'quizforge';
const API_KEY = (import.meta.env.VITE_RAG_API_KEY as string) || '';
const TIMEOUT_MS = 30000; // 30 seconds timeout as requested

export class RAGService {
  /**
   * Sends user message to the production Railway RAG backend and retrieves responses.
   * 
   * @param {ChatRequest} request The payload containing message and session ID.
   * @returns {Promise<ChatResponse>} The normalized chatbot response payload.
   */
  static async sendMessage(request: ChatRequest): Promise<ChatResponse> {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), TIMEOUT_MS);

    try {
      const response = await fetch(`${BASE_URL}/api/v1/chat`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-API-Key': API_KEY,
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
          message: `HTTP error status ${response.status}`,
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

      // Map backend sources (which could be string[] or ChatSource[])
      // Backend returns: sources: ["about.md", "faq.md"] or object[]
      // Normalize it to the ChatSource[] expected by the frontend
      const normalizedSources = (data.sources || []).map((src: any, index: number) => {
        if (typeof src === 'string') {
          return {
            id: `src-${index}-${Date.now()}`,
            title: src,
            document: src,
          };
        }
        return {
          id: src.id || `src-${index}-${Date.now()}`,
          title: src.title || src.document || 'Source',
          url: src.url,
          content: src.content,
          document: src.document || src.title,
          score: src.score,
          page: src.page,
          chunk: src.chunk,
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
