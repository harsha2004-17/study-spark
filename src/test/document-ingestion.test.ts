import { describe, it, expect } from 'vitest';
import {
  normalizeDocumentText,
  countWords,
  chunkPages,
  chunkPlainText,
  computeSha256Hex,
} from '@/lib/documentIngestion';

describe('documentIngestion (zero-storage text-first pipeline)', () => {
  it('normalizes CRLF, strips control chars, and preserves structure', () => {
    const raw = 'Heading\r\n\r\n\r\nLine 1\u0000\u0007\rLine 2   \n\n\nLine 3';
    const normalized = normalizeDocumentText(raw);
    expect(normalized).toBe('Heading\n\nLine 1\nLine 2\n\nLine 3');
  });

  it('counts words accurately', () => {
    expect(countWords('   ')).toBe(0);
    expect(countWords('One   two\nthree\tfour')).toBe(4);
  });

  it('produces deterministic SHA-256 hashes', async () => {
    const h1 = await computeSha256Hex('QuizForge test');
    const h2 = await computeSha256Hex('QuizForge test');
    const h3 = await computeSha256Hex('QuizForge different');
    expect(h1).toHaveLength(64);
    expect(h1).toBe(h2);
    expect(h1).not.toBe(h3);
  });

  it('chunks multi-page text deterministically with page_start and page_end', () => {
    const pages = [
      { pageNumber: 1, text: 'First page paragraph one. '.repeat(40) },
      { pageNumber: 2, text: 'Second page paragraph two. '.repeat(40) },
    ];
    const chunks = chunkPages(pages, 600, 800);
    expect(chunks.length).toBeGreaterThan(2);
    expect(chunks[0].chunk_index).toBe(0);
    expect(chunks[0].page_start).toBe(1);
    expect(chunks[chunks.length - 1].page_end).toBe(2);
    for (const c of chunks) {
      expect(c.char_count).toBe(c.content.length);
      expect(c.token_estimate).toBe(Math.ceil(c.content.length / 4));
      expect(c.chunker_version).toBe(1);
    }
  });

  it('chunks plain text cleanly', () => {
    const text = 'Alpha beta gamma.\n\nDelta epsilon zeta.';
    const chunks = chunkPlainText(text);
    expect(chunks).toHaveLength(1);
    expect(chunks[0].content).toBe(text);
  });
});
