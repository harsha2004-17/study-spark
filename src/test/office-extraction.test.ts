import { describe, it, expect } from 'vitest';
import {
  extractDocxFromBuffer,
  extractPptxFromBuffer,
  extractXlsxFromBuffer,
} from '@/lib/officeExtraction';
import { extractFromFile } from '@/lib/documentIngestion';

/**
 * Minimal uncompressed (STORE, method 0) ZIP builder for deterministic unit tests.
 */
function buildTestZip(files: Record<string, string>): ArrayBuffer {
  const encoder = new TextEncoder();
  const localParts: Uint8Array[] = [];
  const centralParts: Uint8Array[] = [];
  let offset = 0;

  for (const [name, content] of Object.entries(files)) {
    const nameBytes = encoder.encode(name);
    const dataBytes = encoder.encode(content);

    // Local file header (30 bytes + name + data)
    const local = new Uint8Array(30 + nameBytes.length + dataBytes.length);
    const lv = new DataView(local.buffer);
    lv.setUint32(0, 0x04034b50, true);
    lv.setUint16(4, 20, true);
    lv.setUint16(8, 0, true); // STORE
    lv.setUint32(18, dataBytes.length, true);
    lv.setUint32(22, dataBytes.length, true);
    lv.setUint16(26, nameBytes.length, true);
    local.set(nameBytes, 30);
    local.set(dataBytes, 30 + nameBytes.length);
    localParts.push(local);

    // Central directory header (46 bytes + name)
    const central = new Uint8Array(46 + nameBytes.length);
    const cv = new DataView(central.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, 20, true);
    cv.setUint16(6, 20, true);
    cv.setUint16(10, 0, true); // STORE
    cv.setUint32(20, dataBytes.length, true);
    cv.setUint32(24, dataBytes.length, true);
    cv.setUint16(28, nameBytes.length, true);
    cv.setUint32(42, offset, true);
    central.set(nameBytes, 46);
    centralParts.push(central);

    offset += local.length;
  }

  const centralSize = centralParts.reduce((s, p) => s + p.length, 0);
  const eocd = new Uint8Array(22);
  const ev = new DataView(eocd.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(8, Object.keys(files).length, true);
  ev.setUint16(10, Object.keys(files).length, true);
  ev.setUint32(12, centralSize, true);
  ev.setUint32(16, offset, true);

  const total = new Uint8Array(offset + centralSize + 22);
  let cursor = 0;
  for (const p of localParts) {
    total.set(p, cursor);
    cursor += p.length;
  }
  for (const p of centralParts) {
    total.set(p, cursor);
    cursor += p.length;
  }
  total.set(eocd, cursor);
  return total.buffer;
}

describe('Office Document Extraction', () => {
  it('extracts paragraphs from DOCX word/document.xml', async () => {
    const zip = buildTestZip({
      'word/document.xml':
        '<w:document><w:body><w:p><w:r><w:t>Operating Systems &amp; Deadlocks</w:t></w:r></w:p><w:p><w:r><w:t>Coffman conditions explained.</w:t></w:r></w:p></w:body></w:document>',
    });

    const result = await extractDocxFromBuffer(zip);
    expect(result.pageCount).toBe(1);
    expect(result.pages[0].text).toContain('Operating Systems & Deadlocks');
    expect(result.pages[0].text).toContain('Coffman conditions explained.');
  });

  it('extracts ordered slides from PPTX', async () => {
    const zip = buildTestZip({
      'ppt/slides/slide2.xml': '<p:sld><a:p><a:t>Slide Two Content</a:t></a:p></p:sld>',
      'ppt/slides/slide1.xml': '<p:sld><a:p><a:t>Slide One Title</a:t></a:p></p:sld>',
    });

    const result = await extractPptxFromBuffer(zip);
    expect(result.pageCount).toBe(2);
    expect(result.pages[0]).toEqual({ pageNumber: 1, text: 'Slide One Title' });
    expect(result.pages[1]).toEqual({ pageNumber: 2, text: 'Slide Two Content' });
  });

  it('extracts sharedStrings and numeric cells from XLSX', async () => {
    const zip = buildTestZip({
      'xl/sharedStrings.xml': '<sst><si><t>Topic</t></si><si><t>Entropy</t></si></sst>',
      'xl/worksheets/sheet1.xml':
        '<worksheet><sheetData><row><c t="s"><v>0</v></c><c t="s"><v>1</v></c><c><v>42</v></c></row></sheetData></worksheet>',
    });

    const result = await extractXlsxFromBuffer(zip);
    expect(result.pageCount).toBe(1);
    expect(result.pages[0].text).toBe('Topic | Entropy | 42');
  });

  it('rejects corrupted Office ZIP archives and legacy .doc files cleanly', async () => {
    const badZip = new TextEncoder().encode('not-a-zip-file').buffer;
    await expect(extractDocxFromBuffer(badZip)).rejects.toThrow(/ZIP directory not found/i);

    const legacyDoc = new File([new Uint8Array([0xd0, 0xcf, 0x11, 0xe0])], 'notes.doc', {
      type: 'application/msword',
    });
    await expect(extractFromFile(legacyDoc)).rejects.toThrow(/Legacy binary \.doc/i);
  });

  it('rejects empty files and unsupported extensions', async () => {
    const emptyFile = new File([], 'empty.txt', { type: 'text/plain' });
    await expect(extractFromFile(emptyFile)).rejects.toThrow(/empty/i);

    const exeFile = new File(['MZ'], 'bad.exe', { type: 'application/octet-stream' });
    await expect(extractFromFile(exeFile)).rejects.toThrow(/Unsupported file format/i);
  });
});
