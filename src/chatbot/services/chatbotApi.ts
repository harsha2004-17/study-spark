import { ChatRequest, ChatResponse } from '../types/chat';

const BASE_URL = 'https://quizforgerag-production.up.railway.app';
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
      const response = await fetch(`${BASE_URL}/api/v1/chat`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-API-Key': apiKey,
        },
        body: JSON.stringify({
          project_id: 'quizforge',
          session_id: request.sessionId,
          message: request.message.trim(),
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

      return {
        answer: data.answer || '',
        sessionId: request.sessionId,
        sources: data.sources || [],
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
