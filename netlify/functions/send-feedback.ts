import nodemailer from "nodemailer";

interface NetlifyEvent {
  httpMethod: string;
  body: string;
  headers: Record<string, string>;
}

// 1. Reusable helper to generate consistent JSON API responses with security headers
const createResponse = (
  statusCode: number,
  bodyObj: { success: boolean; message: string },
  extraHeaders: Record<string, string> = {}
) => {
  return {
    statusCode,
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
      ...extraHeaders,
    },
    body: JSON.stringify(bodyObj),
  };
};

// 2. Sanitization helper to trim, collapse spaces, preserve line breaks, and strip bad control chars
const sanitizeInput = (val: string): string => {
  if (typeof val !== "string") return "";
  // Remove control characters except newline (\n) and carriage return (\r)
  // eslint-disable-next-line no-control-regex
  const noControlChars = val.replace(/[\x00-\x08\x0B-\x0C\x0E-\x1F\x7F-\x9F]/g, "");
  // Collapse multiple spaces/tabs into a single space
  const collapsedSpaces = noControlChars.replace(/[ \t]+/g, " ");
  return collapsedSpaces.trim();
};

// 3. HTML escaping helper to prevent script injection in the email output
const escapeHtml = (text: string): string => {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
};

// Create transporter outside the handler to reuse connection where possible
const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || "",
  port: parseInt(process.env.SMTP_PORT || "587", 10),
  secure: process.env.SMTP_PORT === "465",
  auth: {
    user: process.env.SMTP_USER || "",
    pass: process.env.SMTP_PASS || "",
  },
});

export const handler = async (event: NetlifyEvent) => {
  // 1. Enforce HTTP Method
  if (event.httpMethod !== "POST") {
    return createResponse(
      405,
      {
        success: false,
        message: "Method Not Allowed. Please use POST.",
      },
      { Allow: "POST" }
    );
  }

  // 2. Validate Content-Type
  const contentTypeKey = Object.keys(event.headers).find(
    (key) => key.toLowerCase() === "content-type"
  );
  const contentTypeValue = contentTypeKey ? event.headers[contentTypeKey] : "";
  if (!contentTypeValue || !contentTypeValue.toLowerCase().startsWith("application/json")) {
    return createResponse(415, {
      success: false,
      message: "Content-Type must be application/json.",
    });
  }

  // 3. Check SMTP configuration (optional if Supabase DB persistence is configured)
  const requiredEnv = ["SMTP_HOST", "SMTP_PORT", "SMTP_USER", "SMTP_PASS", "SMTP_FROM", "SMTP_TO"];
  const smtpConfigured = requiredEnv.every((name) => Boolean(process.env[name]));
  const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || "";
  const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || "";

  if (!smtpConfigured && (!supabaseUrl || !supabaseServiceKey)) {
    const missingEnv = requiredEnv.filter((name) => !process.env[name]);
    console.error(
      `[${new Date().toISOString()}] Server Configuration Error: Missing environment variables: ${missingEnv.join(
        ", "
      )}`
    );
    return createResponse(500, {
      success: false,
      message: "Server configuration error.",
    });
  }

  // 4. Parse incoming body
  let payload;
  try {
    payload = JSON.parse(event.body || "{}");
  } catch (error) {
    return createResponse(400, {
      success: false,
      message: "Malformed JSON in request body.",
    });
  }

  const { rating, feature, feedback } = payload;

  // 5. Basic checks
  if (rating === undefined || rating === null) {
    return createResponse(400, {
      success: false,
      message: "Rating must be between 1 and 5.",
    });
  }

  const ratingNum = Number(rating);
  if (isNaN(ratingNum) || ratingNum < 1 || ratingNum > 5 || !Number.isInteger(ratingNum)) {
    return createResponse(400, {
      success: false,
      message: "Rating must be between 1 and 5.",
    });
  }

  if (typeof feature !== "string" || feature.trim() === "") {
    return createResponse(400, {
      success: false,
      message: "Feature is required.",
    });
  }

  if (typeof feedback !== "string" || feedback.trim() === "") {
    return createResponse(400, {
      success: false,
      message: "Feedback cannot be empty.",
    });
  }

  // 6. Enforce string length limits
  if (feature.length > 100) {
    return createResponse(400, {
      success: false,
      message: "Feedback exceeds maximum allowed length.",
    });
  }

  if (feedback.length > 2000) {
    return createResponse(400, {
      success: false,
      message: "Feedback exceeds maximum allowed length.",
    });
  }

  // 7. Sanitize inputs
  const sanitizedFeature = sanitizeInput(feature);
  const sanitizedFeedback = sanitizeInput(feedback);

  // Perform a final check if sanitization left strings completely empty
  if (sanitizedFeature === "") {
    return createResponse(400, {
      success: false,
      message: "Feature is required.",
    });
  }
  if (sanitizedFeedback === "") {
    return createResponse(400, {
      success: false,
      message: "Feedback cannot be empty.",
    });
  }

  // 8. Escape HTML for inclusion in HTML email body
  const escapedFeature = escapeHtml(sanitizedFeature);
  const escapedFeedback = escapeHtml(sanitizedFeedback);

  const timestamp = new Date().toISOString();

  // 1. Plain-text fallback string
  const textFallback = `New QuizForge Feedback Received

Rating:
${ratingNum}/5

Feature:
${sanitizedFeature}

Feedback:
${sanitizedFeedback}

Submitted:
${timestamp}`;

  // 2. HTML styled string
  const htmlContent = `<!DOCTYPE html>
<html>
<head>
  <style>
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      background-color: #f9fafb;
      margin: 0;
      padding: 20px;
    }
    .card {
      max-width: 500px;
      margin: 0 auto;
      background-color: #ffffff;
      border: 1px solid #e5e7eb;
      border-radius: 12px;
      padding: 24px;
      box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05), 0 2px 4px -1px rgba(0, 0, 0, 0.03);
    }
    .header {
      border-bottom: 1px solid #f3f4f6;
      padding-bottom: 16px;
      margin-bottom: 20px;
    }
    .logo-text {
      font-size: 20px;
      font-weight: bold;
      color: #0f172a;
    }
    .subtitle {
      font-size: 14px;
      color: #64748b;
      margin-top: 4px;
    }
    .section {
      margin-bottom: 20px;
    }
    .label {
      font-size: 12px;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      color: #94a3b8;
      margin-bottom: 6px;
    }
    .value {
      font-size: 15px;
      color: #1e293b;
    }
    .rating-stars {
      color: #f59e0b;
      font-size: 18px;
      font-weight: bold;
    }
    .feedback-box {
      background-color: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 8px;
      padding: 16px;
      font-size: 14px;
      color: #334155;
      line-height: 1.5;
      white-space: pre-wrap;
    }
    .footer {
      font-size: 12px;
      color: #94a3b8;
      border-top: 1px solid #f3f4f6;
      padding-top: 16px;
      margin-top: 24px;
      text-align: right;
    }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="logo-text">QuizForge Feedback</div>
      <div class="subtitle">A user has submitted feedback about their experience.</div>
    </div>
    
    <div class="section">
      <div class="label">⭐ Rating</div>
      <div class="value rating-stars">${ratingNum} / 5</div>
    </div>
    
    <div class="section">
      <div class="label">📂 Feature</div>
      <div class="value">${escapedFeature}</div>
    </div>
    
    <div class="section">
      <div class="label">💬 Feedback</div>
      <div class="feedback-box">${escapedFeedback}</div>
    </div>
    
    <div class="footer">
      🕒 Submitted at ${timestamp}
    </div>
  </div>
</body>
</html>`;

  let persistedToDb = false;
  if (supabaseUrl && supabaseServiceKey) {
    try {
      const dbRes = await fetch(`${supabaseUrl.replace(/\/$/, "")}/rest/v1/user_feedback`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "apikey": supabaseServiceKey,
          "Authorization": `Bearer ${supabaseServiceKey}`,
          "Prefer": "return=minimal",
        },
        body: JSON.stringify({
          feedback_type: sanitizedFeature || "general",
          comment: `[${sanitizedName} <${sanitizedEmail}>] ${sanitizedFeedback}`,
          route: typeof payload?.route === "string" ? payload.route.slice(0, 200) : null,
        }),
      });
      persistedToDb = dbRes.ok;
      if (!dbRes.ok) {
        console.error("Failed to persist feedback to user_feedback:", dbRes.status);
      }
    } catch (dbErr) {
      console.error("Error persisting feedback to user_feedback:", dbErr);
    }
  }

  try {
    if (smtpConfigured) {
      await transporter.sendMail({
        from: process.env.SMTP_FROM || "",
        to: process.env.SMTP_TO || "",
        subject: "New QuizForge Feedback Received",
        text: textFallback,
        html: htmlContent,
      });
    }

    return createResponse(200, {
      success: true,
      message: "Feedback submitted successfully.",
    });
  } catch (error: unknown) {
    const errorTimestamp = new Date().toISOString();
    const errorMsg = error instanceof Error ? error.message : String(error);
    const stackTrace = error instanceof Error ? error.stack : "";
    console.error(`[${errorTimestamp}] Unexpected Error sending mail proxy: ${errorMsg}\nStack: ${stackTrace}`);

    if (persistedToDb) {
      return createResponse(200, {
        success: true,
        message: "Feedback saved successfully.",
      });
    }

    return createResponse(500, {
      success: false,
      message: "Failed to submit feedback.",
    });
  }
};
