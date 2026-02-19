// Client-side text extraction from uploaded files
// For PDF: We extract text using pdf.js-like approach via FileReader
// For DOCX: We parse the XML content

export async function extractTextFromFile(file: File): Promise<string> {
  const extension = file.name.split('.').pop()?.toLowerCase();
  
  if (extension === 'txt') {
    return await file.text();
  }
  
  if (extension === 'pdf') {
    return await extractFromPdf(file);
  }
  
  if (extension === 'docx') {
    return await extractFromDocx(file);
  }
  
  throw new Error(`Unsupported file type: .${extension}. Please upload a PDF, DOCX, or TXT file.`);
}

async function extractFromPdf(file: File): Promise<string> {
  // Use the pdf.js library loaded from CDN
  const arrayBuffer = await file.arrayBuffer();
  const pdfjsLib = (window as any).pdfjsLib;
  
  if (!pdfjsLib) {
    // Fallback: read as text (works for some PDFs)
    const text = await file.text();
    if (text.length > 100 && !text.includes('%PDF')) {
      return text;
    }
    throw new Error("PDF parsing library not loaded. Please try a .txt or .docx file instead.");
  }
  
  const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
  const pages: string[] = [];
  
  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const textContent = await page.getTextContent();
    const pageText = textContent.items
      .map((item: any) => item.str)
      .join(' ');
    pages.push(pageText);
  }
  
  return pages.join('\n\n');
}

async function extractFromDocx(file: File): Promise<string> {
  const arrayBuffer = await file.arrayBuffer();
  
  // DOCX is a ZIP containing XML. We'll use a simple approach.
  // Try to extract text from the raw content
  const text = new TextDecoder().decode(arrayBuffer);
  
  // Extract text between XML tags
  const xmlTextRegex = /<w:t[^>]*>([^<]*)<\/w:t>/g;
  const matches: string[] = [];
  let match;
  
  while ((match = xmlTextRegex.exec(text)) !== null) {
    matches.push(match[1]);
  }
  
  if (matches.length > 0) {
    return matches.join(' ');
  }
  
  // If XML parsing didn't work, try reading as plain text
  const plainText = await file.text();
  if (plainText.length > 50) {
    return plainText;
  }
  
  throw new Error("Could not extract text from DOCX. Please try copying and pasting your resume text instead.");
}

export function calculateJobMatch(resumeSkills: string[], jobSkills: string[]): {
  matchPercentage: number;
  matchedSkills: string[];
  missingSkills: string[];
} {
  const normalizedResumeSkills = resumeSkills.map(s => s.toLowerCase().trim());
  const normalizedJobSkills = jobSkills.map(s => s.toLowerCase().trim());
  
  const matchedSkills: string[] = [];
  const missingSkills: string[] = [];
  
  for (const jobSkill of jobSkills) {
    const normalized = jobSkill.toLowerCase().trim();
    if (normalizedResumeSkills.some(rs => 
      rs.includes(normalized) || normalized.includes(rs) ||
      levenshteinSimilarity(rs, normalized) > 0.8
    )) {
      matchedSkills.push(jobSkill);
    } else {
      missingSkills.push(jobSkill);
    }
  }
  
  const matchPercentage = normalizedJobSkills.length > 0
    ? Math.round((matchedSkills.length / normalizedJobSkills.length) * 100)
    : 0;
  
  return { matchPercentage, matchedSkills, missingSkills };
}

function levenshteinSimilarity(a: string, b: string): number {
  const longer = a.length > b.length ? a : b;
  const shorter = a.length > b.length ? b : a;
  if (longer.length === 0) return 1;
  
  const costs: number[] = [];
  for (let i = 0; i <= shorter.length; i++) {
    let lastValue = i;
    for (let j = 0; j <= longer.length; j++) {
      if (i === 0) { costs[j] = j; }
      else if (j > 0) {
        let newValue = costs[j - 1];
        if (shorter[i - 1] !== longer[j - 1]) {
          newValue = Math.min(newValue, lastValue, costs[j]) + 1;
        }
        costs[j - 1] = lastValue;
        lastValue = newValue;
      }
    }
    if (i > 0) costs[longer.length] = lastValue;
  }
  
  return (longer.length - costs[longer.length]) / longer.length;
}
