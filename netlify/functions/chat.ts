interface NetlifyEvent {
  httpMethod: string;
  body: string;
  headers: Record<string, string>;
}

export const handler = async (event: NetlifyEvent) => {
  // Accept POST requests only
  if (event.httpMethod !== 'POST') {
    return {
      statusCode: 405,
      headers: {
        'Content-Type': 'application/json',
        'Allow': 'POST',
      },
      body: JSON.stringify({
        success: false,
        answer: 'Method Not Allowed',
      }),
    };
  }

  try {
    const RAG_API_KEY = process.env.RAG_API_KEY || '';
    if (!RAG_API_KEY) {
      console.warn('Warning: RAG_API_KEY is not defined in environment variables');
    }

    // Forward the POST request to the Railway production RAG backend securely
    const response = await fetch('https://quizforgerag-production.up.railway.app/api/v1/chat', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-API-Key': RAG_API_KEY,
      },
      body: event.body,
    });

    if (!response.ok) {
      return {
        statusCode: response.status === 401 || response.status === 403 ? 401 : 500,
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          success: false,
          answer: 'Unable to contact QuizForge AI.',
        }),
      };
    }

    const data = await response.json();
    return {
      statusCode: 200,
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(data),
    };
  } catch (error: any) {
    console.error('Error in secure RAG chat proxy function:', error);
    return {
      statusCode: 500,
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        success: false,
        answer: 'Unable to contact QuizForge AI.',
      }),
    };
  }
};
