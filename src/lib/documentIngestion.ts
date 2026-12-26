import { supabase } from '@/integrations/supabase/client';
import { invokeEdgeFunction } from '@/lib/edgeClient';
import { AppNormalizedError, normalizeError } from '@/lib/errorNormalizer';
import { logger } from '@/lib/logger';
import {
  extractDocxFromBuffer,
  extractPptxFromBuffer,
  extractXlsxFromBuffer,
} from './officeExtraction';

export const CHUNKER_VERSION = 1;
export const NORMALIZATION_VERSION = 1;

export const INGESTION_LIMITS = {
  maxPdfBytes: 25 * 1024 * 1024, // 25 MB
  maxTextBytes: 2 * 1024 * 1024, // 2 MB
  maxImageBytes: 8 * 1024 * 1024, // 8 MB
  maxPdfPages: 150,
  maxOcrPages: 10,
  maxContentChars: 500_000,
  targetChunkChars: 1600,
  maxChunkChars: 2000,
};

export type SupportedSourceFormat = 'pdf' | 'docx' | 'pptx' | 'xlsx' | 'txt' | 'md' | 'image' | 'paste';

export interface PageText {
  pageNumber: number;
  text: string;
}

export interface DocumentChunkInput {
  chunk_index: number;
  content: string;
  char_count: number;
  token_estimate: number;
  page_start: number | null;
  page_end: number | null;
  chunker_version: number;
}

export interface ExtractionResult {
  title: string;
  originalFilename: string | null;
  sourceFormat: SupportedSourceFormat;
  contentText: string;
  pages: PageText[];
  pageCount: number | null;
  wordCount: number;
  charCount: number;
  contentHash: string;
  warnings: string[];
  usedOcr: boolean;
}

/**
 * Conservative text normalization:
 * - Normalizes CRLF/CR to LF
 * - Removes null bytes & invalid control chars (keeps \n and \t)
 * - Collapses excessive blank lines while preserving structure & math/code symbols
 */
export function normalizeDocumentText(raw: string): string {
  return raw
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, ' ')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}

export async function computeSha256Hex(text: string): Promise<string> {
  const data = new TextEncoder().encode(text);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

/**
 * Deterministic, sentence/paragraph-boundary aware chunker.
 */
export function chunkPages(
  pages: PageText[],
  targetChars = INGESTION_LIMITS.targetChunkChars,
  maxChars = INGESTION_LIMITS.maxChunkChars
): DocumentChunkInput[] {
  const chunks: DocumentChunkInput[] = [];
  let buffer = '';
  let pageStart: number | null = null;
  let pageEnd: number | null = null;

  const flush = () => {
    const trimmed = buffer.trim();
    if (!trimmed) return;
    chunks.push({
      chunk_index: chunks.length,
      content: trimmed,
      char_count: trimmed.length,
      token_estimate: Math.ceil(trimmed.length / 4),
      page_start: pageStart,
      page_end: pageEnd,
      chunker_version: CHUNKER_VERSION,
    });
    buffer = '';
    pageStart = null;
    pageEnd = null;
  };

  for (const page of pages) {
    const normalizedPage = normalizeDocumentText(page.text);
    if (!normalizedPage) continue;

    const paragraphs = normalizedPage.split(/\n\n+/);
    for (const para of paragraphs) {
      if (para.length > maxChars) {
        // Split oversized paragraph by sentence boundaries
        const sentences = para.split(/(?<=[.!?])\s+/);
        for (const sentence of sentences) {
          if (buffer.length + sentence.length + 1 > maxChars && buffer.length >= 200) {
            flush();
          }
          if (pageStart === null) pageStart = page.pageNumber;
          pageEnd = page.pageNumber;
          buffer = buffer ? `${buffer} ${sentence}` : sentence;
          if (buffer.length >= targetChars) {
            flush();
          }
        }
        continue;
      }

      if (buffer.length + para.length + 2 > maxChars && buffer.length > 0) {
        flush();
      }
      if (pageStart === null) pageStart = page.pageNumber;
      pageEnd = page.pageNumber;
      buffer = buffer ? `${buffer}\n\n${para}` : para;

      if (buffer.length >= targetChars) {
        flush();
      }
    }
  }

  flush();
  return chunks;
}

export function chunkPlainText(text: string): DocumentChunkInput[] {
  return chunkPages([{ pageNumber: 1, text }]);
}

/**
 * Magic-byte file signature check so we don't rely on filename/MIME alone.
 */
async function verifyFileSignature(file: File, expected: 'pdf' | 'image' | 'zip'): Promise<boolean> {
  const slice = await file.slice(0, 12).arrayBuffer();
  const bytes = new Uint8Array(slice);
  if (expected === 'pdf') {
    // %PDF-
    return bytes[0] === 0x25 && bytes[1] === 0x50 && bytes[2] === 0x44 && bytes[3] === 0x46;
  }
  if (expected === 'zip') {
    // PK\x03\x04 or PK\x05\x06 (empty zip)
    return bytes[0] === 0x50 && bytes[1] === 0x4b && (bytes[2] === 0x03 || bytes[2] === 0x05);
  }
  // PNG: 89 50 4E 47
  const isPng = bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47;
  // JPEG: FF D8 FF
  const isJpeg = bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  // WebP: RIFF....WEBP
  const isWebp =
    bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46 &&
    bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50;
  return isPng || isJpeg || isWebp;
}

async function fileToResizedJpegBase64(file: File, maxDim = 1600): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxDim / Math.max(bitmap.width, bitmap.height));
  const width = Math.max(1, Math.round(bitmap.width * scale));
  const height = Math.max(1, Math.round(bitmap.height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');
  ctx.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();

  const dataUrl = canvas.toDataURL('image/jpeg', 0.82);
  return dataUrl.split(',')[1] || '';
}

async function invokeTransientOcr(
  pages: { pageNumber: number; mimeType: string; base64Data: string }[]
): Promise<{ pages: PageText[]; warnings: string[] }> {
  const payload = await invokeEdgeFunction<{ pages?: { pageNumber: number; text: string }[]; warnings?: string[] }>(
    'ocr-extract',
    { pages },
    { hint: 'upload' }
  );

  return {
    pages: (payload?.pages || []).map((p) => ({
      pageNumber: p.pageNumber,
      text: p.text,
    })),
    warnings: payload?.warnings || [],
  };
}

export async function extractFromFile(
  file: File,
  onProgress?: (pct: number, stage: string) => void,
  signal?: AbortSignal
): Promise<ExtractionResult> {
  if (signal?.aborted) {
    throw new Error('Extraction cancelled.');
  }
  if (file.size === 0) {
    throw new Error('The selected file is empty.');
  }

  const ext = file.name.split('.').pop()?.toLowerCase() || '';
  const baseTitle = file.name.replace(/\.[^.]+$/, '') || 'Untitled Document';
  const warnings: string[] = [];

  // TXT / Markdown
  if (ext === 'txt' || ext === 'md' || ext === 'markdown') {
    if (file.size > INGESTION_LIMITS.maxTextBytes) {
      throw new Error('Text/Markdown file exceeds the 2 MB limit.');
    }
    onProgress?.(40, 'Reading text file...');
    const rawText = await file.text();
    const contentText = normalizeDocumentText(rawText);
    if (!contentText) {
      throw new Error('No readable text found in file.');
    }
    const contentHash = await computeSha256Hex(contentText);
    onProgress?.(100, 'Text ready');
    return {
      title: baseTitle,
      originalFilename: file.name,
      sourceFormat: ext === 'txt' ? 'txt' : 'md',
      contentText,
      pages: [{ pageNumber: 1, text: contentText }],
      pageCount: 1,
      wordCount: countWords(contentText),
      charCount: contentText.length,
      contentHash,
      warnings,
      usedOcr: false,
    };
  }

  // Image (PNG, JPG, WEBP) -> Transient OCR
  if (['png', 'jpg', 'jpeg', 'webp'].includes(ext)) {
    if (file.size > INGESTION_LIMITS.maxImageBytes) {
      throw new Error('Image exceeds the 8 MB limit.');
    }
    const validSig = await verifyFileSignature(file, 'image');
    if (!validSig) {
      throw new Error('Invalid image file signature.');
    }
    onProgress?.(30, 'Optimizing image for OCR...');
    const base64Data = await fileToResizedJpegBase64(file);
    onProgress?.(65, 'Running transient OCR...');
    const ocr = await invokeTransientOcr([{ pageNumber: 1, mimeType: 'image/jpeg', base64Data }]);
    warnings.push(...ocr.warnings);

    const contentText = normalizeDocumentText(ocr.pages.map((p) => p.text).join('\n\n'));
    if (!contentText) {
      throw new Error('No readable text could be extracted from this image.');
    }
    const contentHash = await computeSha256Hex(contentText);
    onProgress?.(100, 'Text ready');
    return {
      title: baseTitle,
      originalFilename: file.name,
      sourceFormat: 'image',
      contentText,
      pages: ocr.pages,
      pageCount: 1,
      wordCount: countWords(contentText),
      charCount: contentText.length,
      contentHash,
      warnings,
      usedOcr: true,
    };
  }

  // PDF -> Dynamic import of pdfjs-dist (keeps initial bundle small!)
  if (ext === 'pdf') {
    if (file.size > INGESTION_LIMITS.maxPdfBytes) {
      throw new Error('PDF exceeds the 25 MB limit.');
    }
    const validSig = await verifyFileSignature(file, 'pdf');
    if (!validSig) {
      throw new Error('Invalid PDF file signature.');
    }

    onProgress?.(15, 'Loading PDF parser...');
    const pdfjsLib = await import('pdfjs-dist');
    const workerUrl = (await import('pdfjs-dist/build/pdf.worker.min.mjs?url')).default;
    pdfjsLib.GlobalWorkerOptions.workerSrc = workerUrl;

    const arrayBuffer = await file.arrayBuffer();
    let pdfDoc;
    try {
      pdfDoc = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (msg.toLowerCase().includes('password')) {
        throw new Error('Password-protected PDFs are not supported. Please unlock the PDF first.');
      }
      throw new Error('Could not open this PDF. It may be corrupted.');
    }

    const totalPages = pdfDoc.numPages;
    if (totalPages > INGESTION_LIMITS.maxPdfPages) {
      warnings.push(`PDF has ${totalPages} pages; only the first ${INGESTION_LIMITS.maxPdfPages} pages were extracted.`);
    }
    const pagesToRead = Math.min(totalPages, INGESTION_LIMITS.maxPdfPages);
    const extractedPages: PageText[] = [];
    let totalExtractedChars = 0;

    for (let i = 1; i <= pagesToRead; i++) {
      if (signal?.aborted) {
        throw new Error('Extraction cancelled.');
      }
      const page = await pdfDoc.getPage(i);
      const textContent = await page.getTextContent();
      const pageStr = textContent.items
        .map((item) => ('str' in item ? item.str : ''))
        .join(' ')
        .replace(/\s+/g, ' ')
        .trim();

      extractedPages.push({ pageNumber: i, text: pageStr });
      totalExtractedChars += pageStr.length;
      const pct = 15 + Math.round((i / pagesToRead) * 65);
      onProgress?.(pct, `Extracting page ${i} of ${pagesToRead}...`);
    }

    let usedOcr = false;
    // Detect scanned PDF (avg < 40 chars/page) -> transient OCR on first N pages
    if (totalExtractedChars / Math.max(1, pagesToRead) < 40) {
      usedOcr = true;
      const ocrPageLimit = Math.min(pagesToRead, INGESTION_LIMITS.maxOcrPages);
      if (pagesToRead > INGESTION_LIMITS.maxOcrPages) {
        warnings.push(`Scanned PDF detected. Running OCR on the first ${INGESTION_LIMITS.maxOcrPages} pages.`);
      } else {
        warnings.push('Scanned PDF detected. Running transient OCR (no files stored).');
      }

      const ocrInputs: { pageNumber: number; mimeType: string; base64Data: string }[] = [];
      for (let i = 1; i <= ocrPageLimit; i++) {
        const page = await pdfDoc.getPage(i);
        const viewport = page.getViewport({ scale: 1.5 });
        const canvas = document.createElement('canvas');
        canvas.width = viewport.width;
        canvas.height = viewport.height;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          await page.render({ canvasContext: ctx, viewport, canvas }).promise;
          const base64Data = canvas.toDataURL('image/jpeg', 0.8).split(',')[1] || '';
          ocrInputs.push({ pageNumber: i, mimeType: 'image/jpeg', base64Data });
        }
      }

      onProgress?.(85, 'Running transient OCR...');
      if (signal?.aborted) {
        throw new Error('Extraction cancelled.');
      }
      const ocr = await invokeTransientOcr(ocrInputs);
      warnings.push(...ocr.warnings);
      const ocrByPage = new Map(ocr.pages.map((p) => [p.pageNumber, p.text]));
      for (let idx = 0; idx < extractedPages.length; idx++) {
        const pageNum = extractedPages[idx].pageNumber;
        const ocrText = ocrByPage.get(pageNum);
        if (ocrText && ocrText.trim().length > extractedPages[idx].text.trim().length) {
          extractedPages[idx] = { pageNumber: pageNum, text: ocrText };
        }
      }
    }

    const joined = extractedPages
      .filter((p) => p.text.trim().length > 0)
      .map((p) => `[Page ${p.pageNumber}]\n${p.text.trim()}`)
      .join('\n\n');

    const contentText = normalizeDocumentText(joined).slice(0, INGESTION_LIMITS.maxContentChars);
    if (!contentText) {
      throw new Error('No readable text could be extracted from this PDF.');
    }
    if (joined.length > INGESTION_LIMITS.maxContentChars) {
      warnings.push(`Text exceeded ${INGESTION_LIMITS.maxContentChars.toLocaleString()} characters and was truncated.`);
    }

    const contentHash = await computeSha256Hex(contentText);
    onProgress?.(100, 'Text ready');

    return {
      title: baseTitle,
      originalFilename: file.name,
      sourceFormat: 'pdf',
      contentText,
      pages: extractedPages,
      pageCount: totalPages,
      wordCount: countWords(contentText),
      charCount: contentText.length,
      contentHash,
      warnings,
      usedOcr,
    };
  }

  // Office Open XML: DOCX, PPTX, XLSX
  if (ext === 'docx' || ext === 'pptx' || ext === 'xlsx') {
    if (file.size > INGESTION_LIMITS.maxPdfBytes) {
      throw new Error(`${ext.toUpperCase()} file exceeds the 25 MB limit.`);
    }
    const validSig = await verifyFileSignature(file, 'zip');
    if (!validSig) {
      throw new Error(`Invalid ${ext.toUpperCase()} file signature. Please upload a valid Office Open XML file.`);
    }

    onProgress?.(25, `Reading ${ext.toUpperCase()} archive...`);
    if (signal?.aborted) {
      throw new Error('Extraction cancelled.');
    }
    const buffer = await file.arrayBuffer();

    onProgress?.(60, `Extracting ${ext.toUpperCase()} content...`);
    const officeResult =
      ext === 'docx'
        ? await extractDocxFromBuffer(buffer)
        : ext === 'pptx'
          ? await extractPptxFromBuffer(buffer)
          : await extractXlsxFromBuffer(buffer);

    const joined =
      officeResult.pages.length > 1
        ? officeResult.pages
            .map((p) => `[${ext === 'pptx' ? 'Slide' : 'Sheet'} ${p.pageNumber}]\n${p.text.trim()}`)
            .join('\n\n')
        : officeResult.pages[0]?.text || '';

    const contentText = normalizeDocumentText(joined).slice(0, INGESTION_LIMITS.maxContentChars);
    if (!contentText) {
      throw new Error(`No readable text could be extracted from this ${ext.toUpperCase()} file.`);
    }
    if (joined.length > INGESTION_LIMITS.maxContentChars) {
      warnings.push(`Text exceeded ${INGESTION_LIMITS.maxContentChars.toLocaleString()} characters and was truncated.`);
    }

    const contentHash = await computeSha256Hex(contentText);
    onProgress?.(100, 'Text ready');

    return {
      title: baseTitle,
      originalFilename: file.name,
      sourceFormat: ext,
      contentText,
      pages: officeResult.pages,
      pageCount: officeResult.pageCount,
      wordCount: countWords(contentText),
      charCount: contentText.length,
      contentHash,
      warnings,
      usedOcr: false,
    };
  }

  if (ext === 'doc') {
    throw new Error('Legacy binary .doc files are not supported in browser extraction. Please save as .docx or .pdf and re-upload.');
  }

  throw new Error('Unsupported file format. Please upload PDF, DOCX, PPTX, XLSX, TXT, MD, PNG, JPG, or WEBP.');
}

export async function buildPasteExtraction(title: string, rawText: string): Promise<ExtractionResult> {
  const contentText = normalizeDocumentText(rawText).slice(0, INGESTION_LIMITS.maxContentChars);
  if (contentText.length < 30) {
    throw new Error('Please paste at least 30 characters of study material.');
  }
  const contentHash = await computeSha256Hex(contentText);
  return {
    title: title.trim() || 'Pasted Study Notes',
    originalFilename: null,
    sourceFormat: 'paste',
    contentText,
    pages: [{ pageNumber: 1, text: contentText }],
    pageCount: 1,
    wordCount: countWords(contentText),
    charCount: contentText.length,
    contentHash,
    warnings: [],
    usedOcr: false,
  };
}

export async function checkDuplicateDocument(userId: string, contentHash: string): Promise<{ id: string; title: string } | null> {
  const { data } = await supabase
    .from('documents')
    .select('id, title, filename')
    .eq('user_id', userId)
    .eq('content_hash', contentHash)
    .maybeSingle();

  if (!data) return null;
  const row = data as { id: string; title?: string | null; filename: string };
  return { id: row.id, title: row.title || row.filename };
}

export async function saveTextFirstDocument(extraction: ExtractionResult): Promise<{ documentId: string }> {
  const chunks = extraction.pages.length > 1
    ? chunkPages(extraction.pages)
    : chunkPlainText(extraction.contentText);

  const { data: docId, error } = await (supabase as unknown as { rpc: (fn: string, args: Record<string, unknown>) => Promise<{ data: string | null; error: { message: string } | null }> }).rpc(
    'create_document_with_chunks',
    {
      p_title: extraction.title,
      p_original_filename: extraction.originalFilename,
      p_source_format: extraction.sourceFormat,
      p_content_text: extraction.contentText,
      p_content_hash: extraction.contentHash,
      p_normalization_version: NORMALIZATION_VERSION,
      p_char_count: extraction.charCount,
      p_word_count: extraction.wordCount,
      p_page_count: extraction.pageCount,
      p_chunks: chunks,
    }
  );

  if (error || !docId) {
    throw new AppNormalizedError(normalizeError(error || 'Failed to save document.', 'upload'));
  }

  // Trigger asynchronous knowledge analysis (non-blocking if it fails; user can still generate quiz from saved text)
  void invokeEdgeFunction('analyse-document', { documentId: docId }, { hint: 'document' }).catch((err) => {
    logger.warn('documentIngestion', 'background_analysis', 'Background document analysis deferred', {
      reason: err instanceof Error ? err.message : 'unknown',
    });
  });

  return { documentId: docId };
}
