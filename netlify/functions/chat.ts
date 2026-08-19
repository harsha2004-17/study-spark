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

    // Parse the incoming body to extract message / question safely
    let question = '';
    try {
      const payload = JSON.parse(event.body || '{}');
      question = payload.message || payload.question || '';
    } catch (err) {
      console.error('Failed to parse request body:', err);
    }

    // Forward the POST request to the Railway production RAG backend securely
    const response = await fetch('https://rag-langchain-pinecone-production.up.railway.app/api/v1/query', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-API-Key': RAG_API_KEY,
      },
      body: JSON.stringify({
        question: question.trim(),
        namespace: 'quiz_forge',
      }),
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
