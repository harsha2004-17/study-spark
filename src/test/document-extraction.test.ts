import { describe, it, expect } from "vitest";
import {
  checkIfPdfIsEncrypted,
  extractTextFromPdfBasic,
  findBytePattern,
  extractJpegsFromPdf,
  extractStringsFromBinary,
} from "../../supabase/functions/process-document/extractor";

describe("Document Extraction Helpers", () => {
  describe("checkIfPdfIsEncrypted", () => {
    it("should return true if /Encrypt is present in the PDF data", () => {
      const pdfData = new TextEncoder().encode("%PDF-1.4 ... /Encrypt ... ");
      expect(checkIfPdfIsEncrypted(pdfData)).toBe(true);
    });

    it("should return false if /Encrypt is not present in the PDF data", () => {
      const pdfData = new TextEncoder().encode("%PDF-1.4 ... normal content ... ");
      expect(checkIfPdfIsEncrypted(pdfData)).toBe(false);
    });
  });

  describe("extractTextFromPdfBasic", () => {
    it("should extract text between stream and endstream objects", () => {
      const pdfString = "stream\nHello World from Stream\nendstream";
      const result = extractTextFromPdfBasic(pdfString);
      expect(result.trim()).toBe("Hello World from Stream");
    });

    it("should extract text in parentheses", () => {
      const pdfString = "(Parentheses Text) (Another Word)";
      const result = extractTextFromPdfBasic(pdfString);
      expect(result).toContain("Parentheses Text");
      expect(result).toContain("Another Word");
    });
  });

  describe("findBytePattern", () => {
    it("should find the index of a byte pattern", () => {
      const bytes = new Uint8Array([0x01, 0x02, 0xff, 0xd8, 0x03]);
      const pattern = [0xff, 0xd8];
      expect(findBytePattern(bytes, pattern, 0)).toBe(2);
    });

    it("should return -1 if the pattern is not found", () => {
      const bytes = new Uint8Array([0x01, 0x02, 0x03]);
      const pattern = [0xff, 0xd8];
      expect(findBytePattern(bytes, pattern, 0)).toBe(-1);
    });
  });

  describe("extractJpegsFromPdf", () => {
    it("should extract JPEG streams starting with 0xFF, 0xD8 and ending with 0xFF, 0xD9", () => {
      // Create a dummy PDF with a small image stream (size > 1000 bytes)
      const header = new TextEncoder().encode("header");
      const jpegStart = new Uint8Array([0xFF, 0xD8]);
      const jpegBody = new Uint8Array(1010).fill(0xAA);
      const jpegEnd = new Uint8Array([0xFF, 0xD9]);
      const footer = new TextEncoder().encode("footer");

      const pdfBytes = new Uint8Array(
        header.length + jpegStart.length + jpegBody.length + jpegEnd.length + footer.length
      );
      pdfBytes.set(header, 0);
      pdfBytes.set(jpegStart, header.length);
      pdfBytes.set(jpegBody, header.length + jpegStart.length);
      pdfBytes.set(jpegEnd, header.length + jpegStart.length + jpegBody.length);
      pdfBytes.set(footer, header.length + jpegStart.length + jpegBody.length + jpegEnd.length);

      const jpegs = extractJpegsFromPdf(pdfBytes);
      expect(jpegs.length).toBe(1);
      expect(jpegs[0][0]).toBe(0xFF);
      expect(jpegs[0][1]).toBe(0xD8);
      expect(jpegs[0][jpegs[0].length - 2]).toBe(0xFF);
      expect(jpegs[0][jpegs[0].length - 1]).toBe(0xD9);
    });

    it("should skip JPEG streams that are smaller than 1000 bytes", () => {
      const header = new TextEncoder().encode("header");
      const jpegStart = new Uint8Array([0xFF, 0xD8]);
      const jpegBody = new Uint8Array(500).fill(0xAA);
      const jpegEnd = new Uint8Array([0xFF, 0xD9]);

      const pdfBytes = new Uint8Array(
        header.length + jpegStart.length + jpegBody.length + jpegEnd.length
      );
      pdfBytes.set(header, 0);
      pdfBytes.set(jpegStart, header.length);
      pdfBytes.set(jpegBody, header.length + jpegStart.length);
      pdfBytes.set(jpegEnd, header.length + jpegStart.length + jpegBody.length);

      const jpegs = extractJpegsFromPdf(pdfBytes);
      expect(jpegs.length).toBe(0);
    });
  });

  describe("extractStringsFromBinary", () => {
    it("should extract printable ASCII strings from binary buffer", () => {
      const buffer = new Uint8Array([
        0x00, 0x01, 0x48, 0x65, 0x6c, 0x6c, 0x6f, 0x00, 0x02 // "Hello" is in there
      ]);
      const result = extractStringsFromBinary(buffer);
      expect(result).toContain("Hello");
    });

    it("should extract UTF-16LE strings from binary buffer", () => {
      const buffer = new Uint8Array([
        0x57, 0x00, 0x6f, 0x00, 0x72, 0x00, 0x6c, 0x00, 0x64, 0x00 // "World" in UTF-16LE
      ]);
      const result = extractStringsFromBinary(buffer);
      expect(result).toContain("World");
    });
  });
});
