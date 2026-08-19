import { ChatRequest, ChatResponse } from '../types/chat';

const BASE_URL = 'https://rag-langchain-pinecone-production.up.railway.app';
const TIMEOUT_MS = 25000; // 25 seconds timeout

/**
 * Service to interact with the Chatbot API backend on Railway.
 */
export class ChatbotService {
  /**
   * Sends a message to the AI chatbot backend on Railway.
   * 
   * @param {ChatRequest} request The request payload containing the message and session ID.
   * @returns {Promise<ChatResponse>} The chatbot response payload.
   */
  static async sendMessage(request: ChatRequest): Promise<ChatResponse> {
    const apiKey = (import.meta.env.VITE_CHAT_API_KEY as string) || '';
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), TIMEOUT_MS);

    try {
      const response = await fetch(`${BASE_URL}/api/v1/query`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-API-Key': apiKey,
        },
        body: JSON.stringify({
          question: request.message.trim(),
          namespace: 'quiz_forge',
        }),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        if (response.status === 401 || response.status === 403) {
          throw new Error('UNAUTHORIZED');
        }
        if (response.status === 429) {
          throw new Error('RATE_LIMITED');
        }
        if (response.status >= 500 && response.status <= 504) {
          throw new Error('SERVER_UNAVAILABLE');
        }
        throw new Error(`HTTP_ERROR_${response.status}`);
      }

      const data = await response.json();
      
      // Ensure backend returned a successful status
      if (data && data.success === false) {
        throw new Error(data.message || 'API response returned success: false');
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
      
      // Map AbortError to a custom timeout identifier
      if (error.name === 'AbortError') {
        throw new Error('TIMEOUT');
      }

      if (
        error.message === 'UNAUTHORIZED' ||
        error.message === 'RATE_LIMITED' ||
        error.message === 'SERVER_UNAVAILABLE' ||
        error.message.startsWith('HTTP_ERROR_')
      ) {
        throw error;
      }

      // Browser TypeErrors represent network drops or host resolution failures
      if (error instanceof TypeError) {
        throw new Error('NETWORK_ERROR');
      }
      
      throw error;
    }
  }
}
