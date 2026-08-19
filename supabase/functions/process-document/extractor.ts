export function checkIfPdfIsEncrypted(pdfBytes: Uint8Array): boolean {
  const decoder = new TextDecoder("utf-8", { fatal: false });
  const pdfString = decoder.decode(pdfBytes);
  return pdfString.includes("/Encrypt");
}

export function extractTextFromPdfBasic(pdfString: string): string {
  let extractedText = "";

  // Extract text between stream objects
  const streamMatches = pdfString.match(/stream\n([\s\S]*?)endstream/g);
  if (streamMatches) {
    for (const match of streamMatches) {
      const content = match.replace(/stream\n/, "").replace(/endstream/, "");
      const readableText = content.replace(/[^\x20-\x7E\n]/g, " ").trim();
      if (readableText.length > 20) {
        extractedText += readableText + "\n\n";
      }
    }
  }

  // Also try to find text in parentheses (PDF text objects)
  const textMatches = pdfString.match(/\(([^)]+)\)/g);
  if (textMatches) {
    const additionalText = textMatches
      .map((m) => m.slice(1, -1))
      .filter((t) => t.length > 3 && /[a-zA-Z]/.test(t))
      .join(" ");
    if (additionalText.length > extractedText.length) {
      extractedText = additionalText;
    }
  }
  
  return extractedText;
}

export function findBytePattern(bytes: Uint8Array, pattern: number[], startOffset: number): number {
  for (let i = startOffset; i <= bytes.length - pattern.length; i++) {
    let match = true;
    for (let j = 0; j < pattern.length; j++) {
      if (bytes[i + j] !== pattern[j]) {
        match = false;
        break;
      }
    }
    if (match) return i;
  }
  return -1;
}

export function extractJpegsFromPdf(pdfBytes: Uint8Array): Uint8Array[] {
  const jpegs: Uint8Array[] = [];
  let offset = 0;
  
  while (offset < pdfBytes.length) {
    const start = findBytePattern(pdfBytes, [0xFF, 0xD8], offset);
    if (start === -1) break;
    
    const end = findBytePattern(pdfBytes, [0xFF, 0xD9], start + 2);
    if (end === -1) {
      offset = start + 2;
      continue;
    }
    
    const jpegLength = end + 2 - start;
    if (jpegLength > 1000) {
      const jpegBytes = pdfBytes.subarray(start, start + jpegLength);
      jpegs.push(jpegBytes);
    }
    
    offset = end + 2;
  }
  
  return jpegs;
}

export function extractStringsFromBinary(buffer: Uint8Array): string {
  let result = "";
  
  // 1. Try to extract UTF-16LE strings (common in .doc files)
  let currentString = "";
  for (let i = 0; i < buffer.length - 1; i += 2) {
    const charCode = buffer[i] | (buffer[i+1] << 8);
    if ((charCode >= 0x20 && charCode <= 0x7E) || charCode === 0x0A || charCode === 0x0D || charCode === 0x09) {
      currentString += String.fromCharCode(charCode);
    } else {
      if (currentString.length >= 4) {
        result += currentString + "\n";
      }
      currentString = "";
    }
  }
  if (currentString.length >= 4) {
    result += currentString + "\n";
  }

  // 2. Try to extract ASCII/UTF-8 strings
  let currentAscii = "";
  for (let i = 0; i < buffer.length; i++) {
    const b = buffer[i];
    if ((b >= 0x20 && b <= 0x7E) || b === 0x0A || b === 0x0D || b === 0x09) {
      currentAscii += String.fromCharCode(b);
    } else {
      if (currentAscii.length >= 4) {
        result += currentAscii + "\n";
      }
      currentAscii = "";
    }
  }
  if (currentAscii.length >= 4) {
    result += currentAscii + "\n";
  }

  return result;
}
