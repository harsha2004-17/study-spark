import type { PageText } from './documentIngestion';

interface ZipEntry {
  filename: string;
  compressionMethod: number;
  compressedSize: number;
  uncompressedSize: number;
  localHeaderOffset: number;
}

const EOCD_SIGNATURE = 0x06054b50;
const CENTRAL_DIR_SIGNATURE = 0x02014b50;
const LOCAL_FILE_SIGNATURE = 0x04034b50;

function decodeXmlEntities(text: string): string {
  return text
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, dec) => String.fromCharCode(Number(dec)))
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => String.fromCharCode(parseInt(hex, 16)));
}

function parseZipEntries(buffer: ArrayBuffer): Map<string, ZipEntry> {
  const bytes = new Uint8Array(buffer);
  const view = new DataView(buffer);

  // Locate End of Central Directory (search backwards up to 64KB + 22 bytes)
  const minOffset = Math.max(0, bytes.length - 65557);
  let eocdOffset = -1;
  for (let i = bytes.length - 22; i >= minOffset; i--) {
    if (view.getUint32(i, true) === EOCD_SIGNATURE) {
      eocdOffset = i;
      break;
    }
  }
  if (eocdOffset === -1) {
    throw new Error('Invalid Office document: ZIP directory not found.');
  }

  const totalEntries = view.getUint16(eocdOffset + 10, true);
  const centralDirOffset = view.getUint32(eocdOffset + 16, true);
  const entries = new Map<string, ZipEntry>();
  const decoder = new TextDecoder('utf-8');

  let offset = centralDirOffset;
  for (let i = 0; i < totalEntries && offset + 46 <= bytes.length; i++) {
    if (view.getUint32(offset, true) !== CENTRAL_DIR_SIGNATURE) break;
    const compressionMethod = view.getUint16(offset + 10, true);
    const compressedSize = view.getUint32(offset + 20, true);
    const uncompressedSize = view.getUint32(offset + 24, true);
    const nameLen = view.getUint16(offset + 28, true);
    const extraLen = view.getUint16(offset + 30, true);
    const commentLen = view.getUint16(offset + 32, true);
    const localHeaderOffset = view.getUint32(offset + 42, true);

    const filename = decoder.decode(bytes.subarray(offset + 46, offset + 46 + nameLen));
    entries.set(filename, {
      filename,
      compressionMethod,
      compressedSize,
      uncompressedSize,
      localHeaderOffset,
    });

    offset += 46 + nameLen + extraLen + commentLen;
  }

  return entries;
}

async function readZipEntryText(buffer: ArrayBuffer, entry: ZipEntry): Promise<string> {
  const bytes = new Uint8Array(buffer);
  const view = new DataView(buffer);
  const pos = entry.localHeaderOffset;

  if (pos + 30 > bytes.length || view.getUint32(pos, true) !== LOCAL_FILE_SIGNATURE) {
    throw new Error(`Corrupted ZIP entry: ${entry.filename}`);
  }

  const nameLen = view.getUint16(pos + 26, true);
  const extraLen = view.getUint16(pos + 28, true);
  const dataStart = pos + 30 + nameLen + extraLen;
  const compressed = bytes.subarray(dataStart, dataStart + entry.compressedSize);

  let rawBytes: Uint8Array;
  if (entry.compressionMethod === 0) {
    rawBytes = compressed;
  } else if (entry.compressionMethod === 8) {
    if (typeof DecompressionStream === 'undefined') {
      throw new Error('Browser does not support DecompressionStream for Office extraction.');
    }
    const ds = new DecompressionStream('deflate-raw');
    const stream = new Blob([compressed as unknown as BlobPart]).stream().pipeThrough(ds);
    const decompressed = await new Response(stream).arrayBuffer();
    rawBytes = new Uint8Array(decompressed);
  } else {
    throw new Error(`Unsupported ZIP compression method (${entry.compressionMethod}) in ${entry.filename}.`);
  }

  return new TextDecoder('utf-8').decode(rawBytes);
}

function extractXmlParagraphs(xml: string, paragraphTag: string, textTag: string): string {
  const pRegex = new RegExp(`<${paragraphTag}\\b[^>]*>([\\s\\S]*?)<\\/${paragraphTag}>`, 'g');
  const tRegex = new RegExp(`<${textTag}\\b[^>]*>([\\s\\S]*?)<\\/${textTag}>`, 'g');
  const paragraphs: string[] = [];

  let pMatch: RegExpExecArray | null;
  while ((pMatch = pRegex.exec(xml)) !== null) {
    const inner = pMatch[1];
    const parts: string[] = [];
    let tMatch: RegExpExecArray | null;
    while ((tMatch = tRegex.exec(inner)) !== null) {
      parts.push(decodeXmlEntities(tMatch[1]));
    }
    const line = parts.join('').replace(/\s+/g, ' ').trim();
    if (line) paragraphs.push(line);
  }

  return paragraphs.join('\n\n');
}

export async function extractDocxFromBuffer(
  buffer: ArrayBuffer
): Promise<{ pages: PageText[]; pageCount: number }> {
  const entries = parseZipEntries(buffer);
  const docEntry = entries.get('word/document.xml');
  if (!docEntry) {
    throw new Error('Invalid DOCX file: word/document.xml not found.');
  }

  const xml = await readZipEntryText(buffer, docEntry);
  const text = extractXmlParagraphs(xml, 'w:p', 'w:t');
  if (!text.trim()) {
    throw new Error('No readable text found in DOCX document.');
  }

  return {
    pages: [{ pageNumber: 1, text }],
    pageCount: 1,
  };
}

export async function extractPptxFromBuffer(
  buffer: ArrayBuffer
): Promise<{ pages: PageText[]; pageCount: number }> {
  const entries = parseZipEntries(buffer);
  const slideEntries = Array.from(entries.values())
    .filter((e) => /^ppt\/slides\/slide\d+\.xml$/i.test(e.filename))
    .sort((a, b) => {
      const numA = parseInt(a.filename.match(/slide(\d+)\.xml/i)?.[1] || '0', 10);
      const numB = parseInt(b.filename.match(/slide(\d+)\.xml/i)?.[1] || '0', 10);
      return numA - numB;
    });

  if (slideEntries.length === 0) {
    throw new Error('Invalid PPTX file: no slides found.');
  }

  const pages: PageText[] = [];
  for (let i = 0; i < slideEntries.length; i++) {
    const xml = await readZipEntryText(buffer, slideEntries[i]);
    const slideText = extractXmlParagraphs(xml, 'a:p', 'a:t');
    if (slideText.trim()) {
      pages.push({ pageNumber: i + 1, text: slideText });
    }
  }

  if (pages.length === 0) {
    throw new Error('No readable text found in PPTX presentation.');
  }

  return {
    pages,
    pageCount: slideEntries.length,
  };
}

function parseSharedStrings(xml: string): string[] {
  const siRegex = /<si\b[^>]*>([\s\S]*?)<\/si>/g;
  const tRegex = /<t\b[^>]*>([\s\S]*?)<\/t>/g;
  const strings: string[] = [];

  let siMatch: RegExpExecArray | null;
  while ((siMatch = siRegex.exec(xml)) !== null) {
    const parts: string[] = [];
    let tMatch: RegExpExecArray | null;
    while ((tMatch = tRegex.exec(siMatch[1])) !== null) {
      parts.push(decodeXmlEntities(tMatch[1]));
    }
    strings.push(parts.join(''));
  }

  return strings;
}

export async function extractXlsxFromBuffer(
  buffer: ArrayBuffer
): Promise<{ pages: PageText[]; pageCount: number }> {
  const entries = parseZipEntries(buffer);
  const sharedEntry = entries.get('xl/sharedStrings.xml');
  const sharedStrings = sharedEntry ? parseSharedStrings(await readZipEntryText(buffer, sharedEntry)) : [];

  const sheetEntries = Array.from(entries.values())
    .filter((e) => /^xl\/worksheets\/sheet\d+\.xml$/i.test(e.filename))
    .sort((a, b) => {
      const numA = parseInt(a.filename.match(/sheet(\d+)\.xml/i)?.[1] || '0', 10);
      const numB = parseInt(b.filename.match(/sheet(\d+)\.xml/i)?.[1] || '0', 10);
      return numA - numB;
    });

  if (sheetEntries.length === 0) {
    throw new Error('Invalid XLSX file: no worksheets found.');
  }

  const pages: PageText[] = [];
  for (let i = 0; i < sheetEntries.length; i++) {
    const xml = await readZipEntryText(buffer, sheetEntries[i]);
    const rowRegex = /<row\b[^>]*>([\s\S]*?)<\/row>/g;
    const cellRegex = /<c\b([^>]*)>([\s\S]*?)<\/c>/g;
    const rows: string[] = [];

    let rowMatch: RegExpExecArray | null;
    while ((rowMatch = rowRegex.exec(xml)) !== null) {
      const rowCells: string[] = [];
      let cellMatch: RegExpExecArray | null;
      while ((cellMatch = cellRegex.exec(rowMatch[1])) !== null) {
        const attrs = cellMatch[1];
        const inner = cellMatch[2];
        const typeMatch = attrs.match(/\bt="([^"]+)"/);
        const cellType = typeMatch ? typeMatch[1] : '';

        if (cellType === 'inlineStr') {
          const tMatch = inner.match(/<t\b[^>]*>([\s\S]*?)<\/t>/);
          if (tMatch) rowCells.push(decodeXmlEntities(tMatch[1]).trim());
        } else {
          const vMatch = inner.match(/<v\b[^>]*>([\s\S]*?)<\/v>/);
          if (vMatch) {
            const rawVal = decodeXmlEntities(vMatch[1]).trim();
            if (cellType === 's') {
              const idx = parseInt(rawVal, 10);
              if (Number.isFinite(idx) && sharedStrings[idx] !== undefined) {
                rowCells.push(sharedStrings[idx].trim());
              }
            } else {
              rowCells.push(rawVal);
            }
          }
        }
      }
      const line = rowCells.filter(Boolean).join(' | ');
      if (line) rows.push(line);
    }

    if (rows.length > 0) {
      pages.push({ pageNumber: i + 1, text: rows.join('\n') });
    }
  }

  if (pages.length === 0) {
    throw new Error('No readable text found in XLSX workbook.');
  }

  return {
    pages,
    pageCount: sheetEntries.length,
  };
}
