import crypto from "crypto";

export interface AIAnalysisResult {
  aiScore: number;
  authenticity: string;
  issuerDetected: string;
  certificateNumber: string;
  nameMatchPercent: number;
  tamperingRisk: string;
  riskDetails: string[];
  extractedName: string;
  extractedCourse: string;
  extractedDate: string;
}

/**
 * Simulates analyzing an uploaded certificate using an AI/OCR model.
 * In a production environment, this would call a Vision API (like Gemini Pro Vision or OpenAI GPT-4o).
 */
export async function analyzeCertificate(
  fileName: string,
  fileType: string,
  fileSize: number,
  candidateName: string
): Promise<AIAnalysisResult> {
  // Simulate API delay
  await new Promise((resolve) => setTimeout(resolve, 1500));

  const lowerName = fileName.toLowerCase();
  
  // Extract info based on filename heuristics
  let issuerDetected = "ChainSkill Institute";
  if (lowerName.includes("university") || lowerName.includes("nova")) {
    issuerDetected = "TechNova University";
  } else if (lowerName.includes("academy") || lowerName.includes("web3")) {
    issuerDetected = "Web3 Academy";
  } else if (lowerName.includes("blocklabs")) {
    issuerDetected = "BlockLabs";
  } else if (lowerName.includes("future")) {
    issuerDetected = "FutureCode Academy";
  }

  let extractedCourse = "Solidity Smart Contract Development";
  if (lowerName.includes("react")) {
    extractedCourse = "Advanced React & Next.js Frameworks";
  } else if (lowerName.includes("python")) {
    extractedCourse = "Python for Data Science & AI";
  } else if (lowerName.includes("security") || lowerName.includes("cyber")) {
    extractedCourse = "Cybersecurity Fundamentals";
  } else if (lowerName.includes("marketing")) {
    extractedCourse = "Web3 Growth & Digital Marketing";
  }

  // Generate a realistic certificate number
  const hash = crypto.createHash("md5").update(fileName + fileSize).digest("hex").substring(0, 8).toUpperCase();
  const certificateNumber = `CERT-${hash}`;

  // Analyze tempering risk & name matching
  const riskDetails: string[] = [];
  let aiScore = 95;
  let nameMatchPercent = 100;
  
  // Risk triggers based on mock parameters
  if (fileSize < 10000) { // Tiny files might be empty or blank mockups
    aiScore -= 20;
    riskDetails.push("Low-resolution image or extremely small file size detected.");
  }

  // Simulated metadata tampering check
  if (lowerName.includes("edit") || lowerName.includes("mock") || lowerName.includes("untitled")) {
    aiScore -= 30;
    riskDetails.push("Suspicious filename metadata detected ('edited' / 'mock' / 'untitled').");
  }

  // Check matching candidate name
  const candidateWords = candidateName.toLowerCase().split(" ");
  const matchesAnyWord = candidateWords.some(word => word.length > 2 && lowerName.includes(word));
  
  if (!matchesAnyWord && candidateName) {
    nameMatchPercent = 20; // Bad match
    aiScore -= 25;
    riskDetails.push("Extracted recipient name from certificate does not match profile name.");
  }

  let tamperingRisk = "Low";
  let authenticity = "High";

  if (aiScore < 50) {
    tamperingRisk = "High";
    authenticity = "Suspicious";
  } else if (aiScore < 80) {
    tamperingRisk = "Medium";
    authenticity = "Medium";
  }

  return {
    aiScore: Math.max(10, aiScore),
    authenticity,
    issuerDetected,
    certificateNumber,
    nameMatchPercent,
    tamperingRisk,
    riskDetails: riskDetails.length > 0 ? riskDetails : ["No major text or layout inconsistencies detected.", "Issuer logos and signatures successfully verified."],
    extractedName: candidateName || "John Doe",
    extractedCourse,
    extractedDate: new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" }),
  };
}

/**
 * Perform fraud risk evaluation for the fraud log.
 */
export function calculateFraudScore(aiResult: AIAnalysisResult, isHashDuplicate: boolean, isIssuerVerified: boolean) {
  let riskScore = 10; // Base risk score
  const reasons: string[] = [];

  if (aiResult.tamperingRisk === "High") {
    riskScore += 40;
    reasons.push("AI flag: High risk of metadata/text tampering");
  } else if (aiResult.tamperingRisk === "Medium") {
    riskScore += 20;
    reasons.push("AI flag: Minor layout inconsistencies");
  }

  if (aiResult.nameMatchPercent < 80) {
    riskScore += 30;
    reasons.push("Profile name mismatch with certificate text");
  }

  if (isHashDuplicate) {
    riskScore += 50;
    reasons.push("Duplicate document hash: Certificate already registered in system");
  }

  if (!isIssuerVerified) {
    riskScore += 15;
    reasons.push("Issuer registry: Credential issued by an unverified organization");
  }

  return {
    score: Math.min(100, riskScore),
    level: riskScore >= 70 ? "HIGH" : riskScore >= 40 ? "MEDIUM" : "LOW",
    reasons: reasons.length > 0 ? reasons : ["No anomalous features or behaviors found."],
  };
}
