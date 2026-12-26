// @ts-nocheck — Supabase Edge Function (runs on Deno, not Node/browser)
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { buildCorsHeaders, handleCorsPreflight } from "../_shared/cors.ts";
import { callAiWithFallback, logAiTelemetry } from "../_shared/ai.ts";

async function fetchWithTimeout(url: string, init: RequestInit = {}, timeoutMs = 15000): Promise<Response> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
        return await fetch(url, { ...init, signal: controller.signal });
    } finally {
        clearTimeout(timer);
    }
}

/* ═══════════════════════════════════════════
   Domain filtering
   ═══════════════════════════════════════════ */
const ALLOWED_DOMAINS = [
    "wikipedia.org", "geeksforgeeks.org", "tutorialspoint.com",
    "docs.oracle.com", "docs.python.org", "developer.mozilla.org", "learn.microsoft.com",
];

function isAllowedDomain(url: string): boolean {
    try {
        const hostname = new URL(url).hostname;
        if (hostname.endsWith(".edu")) return true;
        return ALLOWED_DOMAINS.some((d) => hostname === d || hostname.endsWith("." + d));
    } catch { return false; }
}

function extractDomain(url: string): string {
    try { return new URL(url).hostname; } catch { return url; }
}

/* ═══════════════════════════════════════════
   Content cleaning
   ═══════════════════════════════════════════ */
function cleanContent(markdown: string): string {
    let text = markdown;
    text = text.replace(/^#{1,3}\s*(References|See Also|External Links|Further Reading|Navigation|Related Articles|Categories)[\s\S]*?(?=^#{1,3}\s|\z)/gim, "");
    text = text.replace(/\[([^\]]+)\]\([^)]+\)/g, "$1");
    text = text.replace(/!\[[^\]]*\]\([^)]+\)/g, "");
    text = text.replace(/<[^>]+>/g, "");
    text = text.replace(/^(Previous|Next|Home|Back to top|Jump to|Contents|Menu)\b.*$/gim, "");
    text = text.replace(/^(Advertisement|Sponsored|Related Links|Popular Articles).*$/gim, "");
    text = text.replace(/\n{3,}/g, "\n\n");
    return text.trim();
}

/* ═══════════════════════════════════════════
   CHUNKING — split content into ~2000-char segments
   on paragraph/sentence boundaries for clean token windows.
   token_estimate = ceil(chars / 4)  (GPT rough estimate)
   ═══════════════════════════════════════════ */
const CHUNK_TARGET = 2000;  // target chars per chunk
const CHUNK_MAX = 2400;  // hard max before forced split

interface ContentChunk {
    content: string;
    char_count: number;
    token_estimate: number;
}

function chunkContent(text: string): ContentChunk[] {
    const chunks: ContentChunk[] = [];
    // Split on double-newline (paragraph boundaries)
    const paragraphs = text.split(/\n\n+/);
    let current = "";

    for (const para of paragraphs) {
        const trimmed = para.trim();
        if (!trimmed) continue;

        if (current.length + trimmed.length + 2 <= CHUNK_MAX) {
            current += (current ? "\n\n" : "") + trimmed;
        } else {
            // Flush current chunk if non-empty
            if (current.length > 0) {
                chunks.push(makeChunk(current));
                current = "";
            }
            // If a single paragraph is over CHUNK_MAX, split on sentences
            if (trimmed.length > CHUNK_MAX) {
                const sentences = trimmed.match(/[^.!?]+[.!?]+\s*/g) || [trimmed];
                let sentBuf = "";
                for (const sent of sentences) {
                    if (sentBuf.length + sent.length <= CHUNK_TARGET) {
                        sentBuf += sent;
                    } else {
                        if (sentBuf) chunks.push(makeChunk(sentBuf.trim()));
                        sentBuf = sent;
                    }
                }
                if (sentBuf.trim()) current = sentBuf.trim();
            } else {
                current = trimmed;
            }
        }

        // Flush when target reached
        if (current.length >= CHUNK_TARGET) {
            chunks.push(makeChunk(current));
            current = "";
        }
    }

    if (current.trim()) chunks.push(makeChunk(current.trim()));
    return chunks;
}

function makeChunk(content: string): ContentChunk {
    const char_count = content.length;
    return { content, char_count, token_estimate: Math.ceil(char_count / 4) };
}

/* ═══════════════════════════════════════════
   Main handler
   ═══════════════════════════════════════════ */
serve(async (req: Request) => {
    const preflight = handleCorsPreflight(req);
    if (preflight) return preflight;
    const corsHeaders = buildCorsHeaders(req);

    try {
        const serpApiKey = Deno.env.get("SERPAPI_KEY") || Deno.env.get("SERPAPI_API_KEY");
        const firecrawlKey = Deno.env.get("FIRECRAWL_KEY");
        const aiApiKey = Deno.env.get("AI_API_KEY");
        const aiModel = Deno.env.get("AI_MODEL") || "gpt-4o-mini";

        if (req.method === "GET") {
            return new Response(
                JSON.stringify({
                    configured: Boolean(serpApiKey?.trim() && firecrawlKey?.trim() && aiApiKey?.trim()),
                    hasSerpApiKey: Boolean(serpApiKey?.trim()),
                    hasFirecrawlKey: Boolean(firecrawlKey?.trim()),
                    hasAiApiKey: Boolean(aiApiKey?.trim()),
                }),
                { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
            );
        }

        console.log("[STEP 0] Parsing request body...");
        const body = await req.json().catch(() => null);

        if (body?.action === "status" || body?.checkStatus === true) {
            return new Response(
                JSON.stringify({
                    configured: Boolean(serpApiKey?.trim() && firecrawlKey?.trim() && aiApiKey?.trim()),
                    hasSerpApiKey: Boolean(serpApiKey?.trim()),
                    hasFirecrawlKey: Boolean(firecrawlKey?.trim()),
                    hasAiApiKey: Boolean(aiApiKey?.trim()),
                }),
                { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
            );
        }

        const topic = body?.topic;
        const difficulty = body?.difficulty || "medium";
        const rawCount = Number(body?.questionCount ?? 10);
        const questionCount = Number.isFinite(rawCount) ? Math.min(30, Math.max(1, Math.round(rawCount))) : 10;
        const mode = body?.mode === "exam" ? "exam" : "practice";
        const timeLimitMinutes = typeof body?.timeLimitMinutes === "number" ? Math.min(180, Math.max(1, body.timeLimitMinutes)) : null;
        console.log("[STEP 0] Request:", { topic, difficulty, questionCount, mode });

        if (!topic || typeof topic !== "string" || topic.trim().length < 2 || topic.trim().length > 200) {
            return new Response(
                JSON.stringify({ error: "A valid topic (2-200 characters) is required." }),
                { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
            );
        }

        const cleanedTopic = topic.trim();

        console.log("[STEP 1] Reading env vars...");
        const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
        const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

        console.log("[STEP 1] Env check:", {
            hasSerpApiKey: !!serpApiKey, hasFirecrawlKey: !!firecrawlKey,
            hasAiApiKey: !!aiApiKey, aiModel,
        });

        if (!serpApiKey) throw new Error("SERPAPI_KEY is not configured");
        if (!firecrawlKey) throw new Error("FIRECRAWL_KEY is not configured");
        if (!aiApiKey) throw new Error("AI_API_KEY is not configured");

        const supabase = createClient(supabaseUrl, supabaseServiceKey);

        // Auth
        console.log("[STEP 2] Authenticating user...");
        const authHeader = req.headers.get("Authorization");
        let userId: string | null = null;
        if (authHeader?.startsWith("Bearer ")) {
            const token = authHeader.replace("Bearer ", "");
            const { data: authData } = await supabase.auth.getUser(token);
            userId = authData?.user?.id || null;
        }
        if (!userId) {
            return new Response(
                JSON.stringify({ error: "Authentication required" }),
                { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
            );
        }

        /* ── STEP 3: Create quiz record first (needed as FK for scraped_chunks) ── */
        console.log("[STEP 3] Creating quiz record...");
        const { data: quiz, error: quizError } = await supabase
            .from("quizzes")
            .insert({
                user_id: userId,
                document_id: null,
                title: `Topic: ${cleanedTopic}`,
                question_count: questionCount,
                mode,
                time_limit_minutes: mode === "exam" ? timeLimitMinutes : null,
                exam_type: "general",
                topic_name: cleanedTopic,
                source_type: "topic",
            })
            .select()
            .single();

        if (quizError || !quiz) {
            console.error("Quiz creation error:", quizError);
            return new Response(
                JSON.stringify({ error: "Failed to save quiz. Please try again." }),
                { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
            );
        }
        console.log("[STEP 3] Quiz created:", quiz.id);

        /* ── STEP 4: Check DB for existing chunks for this topic (cache) ── */
        console.log("[STEP 4] Checking DB cache for existing chunks on topic:", cleanedTopic);
        interface ChunkRow { id: string; source_id: string; chunk_index: number; content: string; char_count: number; token_estimate: number; }
        interface SourceRow { id: string; url: string; domain: string; title: string | null; chunk_count: number | null; }

        let studyChunks: ChunkRow[] = [];
        let savedSources: SourceRow[] = [];
        let isDbCacheHit = false;

        // Look for chunks from a recent quiz on the same topic (last 7 days)
        const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
        const { data: existingSources } = await supabase
            .from("scraped_sources")
            .select("id, url, domain, title, chunk_count")
            .eq("topic", cleanedTopic)
            .gte("scraped_at", sevenDaysAgo)
            .order("scraped_at", { ascending: false })
            .limit(3);

        if (existingSources && existingSources.length > 0) {
            const sourceIds = existingSources.map((s: SourceRow) => s.id);

            const { data: existingChunks } = await supabase
                .from("scraped_chunks")
                .select("id, source_id, chunk_index, content, char_count, token_estimate")
                .in("source_id", sourceIds)
                .order("source_id")
                .order("chunk_index");

            if (existingChunks && existingChunks.length > 0) {
                console.log(`[STEP 4] DB cache hit — ${existingChunks.length} chunks from ${existingSources.length} sources`);
                isDbCacheHit = true;
                studyChunks = existingChunks as ChunkRow[];
                savedSources = existingSources as SourceRow[];

                // Insert new scraped_sources rows pointing to the same URLs (for new quiz FK)
                // so the new quiz also has its own source rows
                const newSourceInserts = existingSources.map((s: SourceRow) => ({
                    quiz_id: quiz.id,
                    topic: cleanedTopic,
                    url: s.url,
                    domain: s.domain,
                    title: s.title,
                    chunk_count: s.chunk_count,
                }));
                const { data: newSources, error: newSrcErr } = await supabase
                    .from("scraped_sources")
                    .insert(newSourceInserts)
                    .select("id, url, domain, title, chunk_count");

                if (!newSrcErr && newSources) {
                    // Copy chunks to new source rows
                    const chunkCopies: object[] = [];
                    for (const ns of newSources as SourceRow[]) {
                        // Find the old source for this URL
                        const oldSrc = existingSources.find((es: SourceRow) => es.url === ns.url);
                        if (!oldSrc) continue;
                        const srcChunks = (existingChunks as ChunkRow[]).filter(c => c.source_id === oldSrc.id);
                        for (const c of srcChunks) {
                            chunkCopies.push({
                                source_id: ns.id,
                                quiz_id: quiz.id,
                                chunk_index: c.chunk_index,
                                content: c.content,
                                char_count: c.char_count,
                                token_estimate: c.token_estimate,
                            });
                        }
                    }
                    if (chunkCopies.length > 0) {
                        const { data: copiedChunks } = await supabase.from("scraped_chunks").insert(chunkCopies).select("id, source_id, chunk_index, content, char_count, token_estimate");
                        // Use the new chunk IDs for question linking
                        if (copiedChunks) studyChunks = copiedChunks as ChunkRow[];
                    }
                    savedSources = newSources as SourceRow[];
                }
            }
        }

        /* ── STEP 5: Scrape fresh content if no DB cache ── */
        if (!isDbCacheHit) {
            console.log("[STEP 5] No DB cache. Calling SerpAPI for:", cleanedTopic);
            const searchQuery = `${cleanedTopic} explanation site:wikipedia.org OR site:geeksforgeeks.org OR site:edu`;
            const serpUrl = `https://serpapi.com/search.json?q=${encodeURIComponent(searchQuery)}&api_key=${serpApiKey}&num=10`;
            const serpRes = await fetchWithTimeout(serpUrl, {}, 15000);
            console.log("[STEP 5] SerpAPI response status:", serpRes.status);

            if (!serpRes.ok) {
                const errBody = await serpRes.text();
                console.error("[STEP 5] SerpAPI error:", serpRes.status, errBody);
                await supabase.from("quizzes").delete().eq("id", quiz.id);
                return new Response(
                    JSON.stringify({ error: "Topic not found. Try refining your topic." }),
                    { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } }
                );
            }

            const serpData = await serpRes.json();
            const organicResults: { link: string; title: string }[] = serpData.organic_results || [];
            console.log("[STEP 5] SerpAPI organic results:", organicResults.length);

            if (organicResults.length === 0) {
                await supabase.from("quizzes").delete().eq("id", quiz.id);
                return new Response(
                    JSON.stringify({ error: "Topic not found. Try refining your topic." }),
                    { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } }
                );
            }

            const filteredUrls = organicResults.filter((r) => isAllowedDomain(r.link)).slice(0, 5);
            if (filteredUrls.length === 0) {
                await supabase.from("quizzes").delete().eq("id", quiz.id);
                return new Response(
                    JSON.stringify({ error: "Could not find reliable educational sources for this topic. Try a different topic." }),
                    { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } }
                );
            }

            console.log("Filtered URLs:", filteredUrls.map((u) => u.link));

            // Firecrawl scrape (top 3 concurrently)
            const urlsToScrape = filteredUrls.slice(0, 3);
            const scrapePromises = urlsToScrape.map(async (item) => {
                try {
                    console.log(`Firecrawl: scraping ${item.link}...`);
                    const res = await fetchWithTimeout("https://api.firecrawl.dev/v1/scrape", {
                        method: "POST",
                        headers: {
                            "Authorization": `Bearer ${firecrawlKey}`,
                            "Content-Type": "application/json",
                        },
                        body: JSON.stringify({ url: item.link, formats: ["markdown"], onlyMainContent: true }),
                    }, 20000);

                    if (!res.ok) {
                        console.warn(`Firecrawl HTTP ${res.status} for ${item.link}`);
                        return null;
                    }

                    const responseData = await res.json();
                    const markdown = responseData?.data?.markdown;
                    if (markdown && typeof markdown === "string" && markdown.trim().length > 50) {
                        const cleaned = cleanContent(markdown);
                        return {
                            url: item.link,
                            domain: extractDomain(item.link),
                            title: item.title || extractDomain(item.link),
                            content: cleaned,
                        };
                    }

                    console.warn(`Firecrawl: No usable markdown for ${item.link}`);
                    return null;
                } catch (err) {
                    console.warn(`Firecrawl error for ${item.link}:`, err);
                    return null;
                }
            });

            const rawResults = await Promise.all(scrapePromises);
            const validResults = rawResults.filter(Boolean) as { url: string; domain: string; title: string; content: string }[];
            console.log(`Firecrawl results: ${validResults.length}/${urlsToScrape.length} successful`);

            if (validResults.length === 0) {
                await supabase.from("quizzes").delete().eq("id", quiz.id);
                return new Response(
                    JSON.stringify({ error: "Could not extract content from sources. Please try a different topic." }),
                    { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
                );
            }

            /* ── STEP 6: Chunk + persist to DB ── */
            console.log("[STEP 6] Chunking and persisting scraped content to DB...");
            for (const result of validResults) {
                const chunks = chunkContent(result.content);
                console.log(`  ${result.url}: ${result.content.length} chars → ${chunks.length} chunks`);

                // Insert scraped_source row (metadata only — no raw content blob)
                const { data: sourceRow, error: srcErr } = await supabase
                    .from("scraped_sources")
                    .insert({
                        quiz_id: quiz.id,
                        topic: cleanedTopic,
                        url: result.url,
                        domain: result.domain,
                        title: result.title,
                        char_count: result.content.length,
                        chunk_count: chunks.length,
                        // content column intentionally left null — chunks table holds the content
                    })
                    .select("id, url, domain, title, chunk_count")
                    .single();

                if (srcErr || !sourceRow) {
                    console.error("[STEP 6] scraped_sources insert error:", srcErr);
                    continue;
                }

                savedSources.push(sourceRow as SourceRow);

                // Insert all content chunks
                const chunkInserts = chunks.map((c, idx) => ({
                    source_id: sourceRow.id,
                    quiz_id: quiz.id,
                    chunk_index: idx,
                    content: c.content,
                    char_count: c.char_count,
                    token_estimate: c.token_estimate,
                }));

                const { data: insertedChunks, error: chunkErr } = await supabase
                    .from("scraped_chunks")
                    .insert(chunkInserts)
                    .select("id, source_id, chunk_index, content, char_count, token_estimate");

                if (chunkErr) {
                    console.error("[STEP 6] scraped_chunks insert error:", chunkErr);
                } else if (insertedChunks) {
                    studyChunks.push(...(insertedChunks as ChunkRow[]));
                    console.log(`  Stored ${insertedChunks.length} chunks for ${result.url}`);
                }
            }

            if (studyChunks.length === 0) {
                await supabase.from("quizzes").delete().eq("id", quiz.id);
                return new Response(
                    JSON.stringify({ error: "Failed to store content chunks. Please try again." }),
                    { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
                );
            }
        }

        console.log(`[STEP 6 done] Total chunks available: ${studyChunks.length} from ${savedSources.length} sources`);

        /* ── STEP 7: Assemble study material FROM DB-stored chunks ── */
        // Use up to 15 chunks (≈30 KB, ~7500 tokens) — well within LLM context
        const MAX_CHUNKS_FOR_LLM = 15;
        const selectedChunks = studyChunks.slice(0, MAX_CHUNKS_FOR_LLM);
        const studyMaterial = selectedChunks.map((c, idx) => `[CHUNK ${idx}]\n${c.content}`).join("\n\n---\n\n");

        console.log(`[STEP 7] Study material: ${studyMaterial.length} chars from ${selectedChunks.length} DB chunks`);

        // Primary source chunk to attribute generated questions to
        const primaryChunkId = selectedChunks[0]?.id || null;

        /* ── STEP 8: LLM MCQ Generation from DB-sourced content ── */
        const sourceList = savedSources.length > 0
            ? `\nSources used:\n${savedSources.map((s) => `- ${s.title || s.domain}: ${s.url}`).join("\n")}`
            : "";

        const systemPrompt = `You are an expert competitive exam question generator.

Generate high-quality multiple choice questions from the given study material.

Rules:
- Questions must test conceptual understanding.
- Avoid trivial fact recall.
- 4 options per question labeled A, B, C, D.
- Only one correct answer.
- Provide explanation for ALL options.
- Align difficulty to user selection.
- Strictly educational purpose.
- Output ONLY valid JSON.`;

        const userPrompt = `Topic: ${cleanedTopic}
Difficulty: ${difficulty}
Number of Questions: ${questionCount}
${sourceList}

Source Material (from ${selectedChunks.length} verified DB chunks):
${studyMaterial.substring(0, 12000)}

Generate exactly ${questionCount} multiple choice questions in this JSON format:
[
  {
    "question": "...",
    "chunk_index": 0,
    "options": {
      "A": "...",
      "B": "...",
      "C": "...",
      "D": "..."
    },
    "correct_answer": "A",
    "explanation": {
      "A": "Why A is correct/incorrect",
      "B": "Why B is correct/incorrect",
      "C": "Why C is correct/incorrect",
      "D": "Why D is correct/incorrect"
    }
  }
]

Return ONLY valid JSON array.`;

        let aiContent = "";
        try {
            const aiRes = await callAiWithFallback<string>({
                temperature: 0.5,
                maxTokens: 6000,
                timeoutMs: 45000,
                messages: [
                    { role: "system", content: systemPrompt },
                    { role: "user", content: userPrompt },
                ],
            });
            aiContent = aiRes.rawText;
            await logAiTelemetry({
                supabase,
                userId,
                quizId: quiz.id,
                operationType: "generate_topic_quiz",
                status: "success",
                requestedModel: aiRes.requestedModel,
                actualModel: aiRes.actualModel,
                provider: aiRes.provider,
                fallbackUsed: aiRes.fallbackUsed,
                attemptCount: aiRes.attemptCount,
                totalDurationMs: aiRes.durationMs,
                inputTokens: aiRes.inputTokens,
                outputTokens: aiRes.outputTokens,
                attempts: aiRes.attempts,
            });
        } catch (err) {
            const errObj = err as Error & { failureCategory?: string; attemptedModels?: string[]; attempts?: unknown[] };
            await logAiTelemetry({
                supabase,
                userId,
                quizId: quiz.id,
                operationType: "generate_topic_quiz",
                status: "failed",
                requestedModel: errObj?.attemptedModels?.[0] || "unknown",
                failureCategory: errObj?.failureCategory || "provider_outage",
                attemptCount: Array.isArray(errObj?.attempts) ? errObj.attempts.length : 1,
                attempts: Array.isArray(errObj?.attempts) ? (errObj.attempts as never[]) : [],
            });
            console.error("LLM generation failed:", err);
            await supabase.from("quizzes").delete().eq("id", quiz.id);
            return new Response(
                JSON.stringify({ error: "Quiz generation failed. Please try again." }),
                { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
            );
        }

        console.log("AI response (first 500 chars):", aiContent.substring(0, 500));

        let cleanedAiContent = aiContent.replace(/```json/gi, "").replace(/```/g, "").trim();

        let mcqs: {
            question: string;
            chunk_index?: number;
            options: Record<string, string>;
            correct_answer: string;
            explanation: Record<string, string> | string;
        }[] = [];

        try {
            try {
                const directParsed = JSON.parse(cleanedAiContent);
                if (Array.isArray(directParsed)) { mcqs = directParsed; }
                else { throw new Error("Not an array"); }
            } catch {
                const jsonMatch = cleanedAiContent.match(/\[[\s\S]*\]/);
                if (jsonMatch) { mcqs = JSON.parse(jsonMatch[0]); }
                else { throw new Error("No JSON array found in AI response"); }
            }
        } catch (parseError) {
            console.error("JSON Parse Failed:", parseError);
            await supabase.from("quizzes").delete().eq("id", quiz.id);
            return new Response(
                JSON.stringify({ error: "Quiz generation failed: Invalid JSON returned by model. Please try again." }),
                { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
            );
        }

        // Validate structure
        mcqs = mcqs.filter((q, index) => {
            if (!q.question || typeof q.question !== "string") { console.warn(`Skipping Q${index}: missing question`); return false; }
            if (!q.options || !q.options.A || !q.options.B || !q.options.C || !q.options.D) { console.warn(`Skipping Q${index}: missing options`); return false; }
            if (!q.correct_answer || typeof q.correct_answer !== "string") { console.warn(`Skipping Q${index}: missing correct_answer`); return false; }
            if (!q.explanation) { console.warn(`Skipping Q${index}: missing explanation`); return false; }
            return true;
        });

        console.log(`Validated questions: ${mcqs.length} passed structure check`);

        if (mcqs.length < 3) {
            await supabase.from("quizzes").delete().eq("id", quiz.id);
            return new Response(
                JSON.stringify({ error: "Quiz generation failed: Too few valid questions were generated. Please try again." }),
                { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
            );
        }

        /* ── STEP 9: Save questions — with source_chunk_id for traceability ── */
        console.log("[STEP 9] Saving", mcqs.length, "questions with source chunk links...");
        let savedCount = 0;

        for (let i = 0; i < mcqs.length; i++) {
            const q = mcqs[i];

            const optionsArray = Object.entries(q.options || {}).map(
                ([key, val]) => `${key}. ${val}`
            );

            let explanationStr = "";
            if (typeof q.explanation === "object" && q.explanation !== null) {
                explanationStr = Object.entries(q.explanation).map(([k, v]) => `${k}: ${v}`).join("\n");
            } else if (typeof q.explanation === "string") {
                explanationStr = q.explanation;
            }

            const correctKey = q.correct_answer?.trim();
            const correctOptionText = q.options?.[correctKey]
                ? `${correctKey}. ${q.options[correctKey]}`
                : q.correct_answer;

            // Attribute question to actual source chunk returned by LLM (with fallback)
            const chunkIdx = typeof q.chunk_index === "number" && q.chunk_index >= 0 && q.chunk_index < selectedChunks.length
                ? q.chunk_index
                : (i % selectedChunks.length);
            const chunkForQuestion = selectedChunks[chunkIdx];

            const { data: question, error: qError } = await supabase
                .from("questions")
                .insert({
                    knowledge_unit_id: null,
                    owner_user_id: userId,
                    question_type: "mcq",
                    question_text: q.question,
                    options: optionsArray,
                    correct_answer: correctOptionText,
                    explanation: explanationStr,
                    difficulty: difficulty || "medium",
                    source_chunk_id: chunkForQuestion?.id || primaryChunkId,
                })
                .select()
                .single();

            if (qError || !question) { console.error("Question insert error:", qError); continue; }

            await supabase.from("quiz_questions").insert({
                quiz_id: quiz.id,
                question_id: question.id,
                order_index: savedCount,
            });

            savedCount++;
        }

        await supabase.from("quizzes").update({ question_count: savedCount }).eq("id", quiz.id);

        console.log("[STEP 9] Saved", savedCount, "questions");
        console.log("[COMPLETE] Quiz:", quiz.id, "| Questions:", savedCount, "| Sources:", savedSources.length, "| Chunks:", studyChunks.length);

        return new Response(
            JSON.stringify({
                success: true,
                quizId: quiz.id,
                questionCount: savedCount,
                sources: savedSources.map(s => ({ url: s.url, domain: s.domain, title: s.title, chunk_count: s.chunk_count })),
                chunkCount: studyChunks.length,
            }),
            { headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );

    } catch (error) {
        console.error("Generate topic quiz error:", error instanceof Error ? error.message : "unknown");
        return new Response(
            JSON.stringify({ error: "Topic quiz generation is temporarily unavailable. Please try again shortly." }),
            { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
    }
});
