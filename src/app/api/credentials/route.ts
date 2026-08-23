import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { uploadToIPFS } from "@/lib/ipfs";
import { analyzeCertificate, calculateFraudScore } from "@/lib/ai";
import { registerCredentialOnChain } from "@/lib/blockchain";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const recipient = searchParams.get("recipient");
    const issuerId = searchParams.get("issuerId");

    const where: any = {};
    if (recipient) where.recipientWallet = recipient;
    if (issuerId) where.issuerId = issuerId;

    const credentials = await prisma.credential.findMany({
      where,
      include: { issuer: true },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({ success: true, credentials });
  } catch (error: any) {
    console.error("Fetch credentials error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    
    const recipientWallet = formData.get("recipientWallet") as string;
    const issuerWallet = formData.get("issuerWallet") as string;
    const skillName = formData.get("skillName") as string;
    const expiryStr = formData.get("expiryDate") as string;
    const file = formData.get("file") as File;

    if (!recipientWallet || !issuerWallet || !skillName || !file) {
      return NextResponse.json(
        { error: "Missing required parameters (recipientWallet, issuerWallet, skillName, file)" },
        { status: 400 }
      );
    }

    // Find the Issuer organization in DB
    const issuerUser = await prisma.user.findUnique({
      where: { walletAddress: issuerWallet },
      include: { issuer: true },
    });

    if (!issuerUser || !issuerUser.issuer) {
      return NextResponse.json(
        { error: "Issuer organization not registered in platform. Please create an Issuer profile first." },
        { status: 400 }
      );
    }

    // Convert file to Buffer
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    // Calculate unique Credential ID
    const randomSuffix = Math.floor(100000 + Math.random() * 900000); // 6-digit random
    const credentialId = `SKILL-${new Date().getFullYear()}-${randomSuffix.toString(16).toUpperCase()}`;

    // 1. Trigger simulated AI Certificate Analysis
    // Let's resolve recipient name if profile exists
    const recipientUser = await prisma.user.findUnique({
      where: { walletAddress: recipientWallet },
      include: { profile: true },
    });
    const recipientName = recipientUser?.profile?.name || "Verified Student";

    const aiResult = await analyzeCertificate(file.name, file.type, file.size, recipientName);

    // 2. Upload metadata to simulated IPFS
    const expiryDate = expiryStr ? new Date(expiryStr) : undefined;
    
    // We get IPFS URL and file hash
    const ipfsUpload = await uploadToIPFS(buffer, file.name, {
      credentialId,
      recipientWallet,
      issuerName: issuerUser.issuer.name,
      issuerWallet,
      skillName,
      issueDate: new Date().toISOString(),
      expiryDate: expiryDate?.toISOString(),
      aiScore: aiResult.aiScore,
    });

    // 3. Check for Duplicate Hash
    const existingHash = await prisma.credential.findUnique({
      where: { documentHash: ipfsUpload.documentHash },
    });

    const isDuplicate = !!existingHash;

    // 4. Calculate Fraud Risk Score
    const fraudResult = calculateFraudScore(aiResult, isDuplicate, issuerUser.issuer.isVerified);

    // 5. Register on Blockchain
    const blockchainResult = await registerCredentialOnChain({
      credentialId,
      recipientWallet,
      skillName,
      expiryDate,
      documentHash: ipfsUpload.documentHash,
      ipfsCID: ipfsUpload.cid,
    });

    // 6. Generate QR code link
    const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
    const publicVerifyUrl = `${appUrl}/verify/${credentialId}`;
    // We can use a standard QR service or mock SVG/image path. Let's use a beautiful SVG layout or QR placeholder
    const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(publicVerifyUrl)}`;

    // Save uploaded file locally in public folder for viewing
    const uploadsDir = path.join(process.cwd(), "public", "uploads");
    if (!fs.existsSync(uploadsDir)) {
      fs.mkdirSync(uploadsDir, { recursive: true });
    }
    const localDocUrl = `/uploads/${ipfsUpload.cid}${path.extname(file.name) || ".png"}`;
    fs.writeFileSync(path.join(process.cwd(), "public", localDocUrl), buffer);

    // 7. Store Credential in database
    const credential = await prisma.credential.create({
      data: {
        credentialId,
        recipientWallet,
        issuerId: issuerUser.issuer.id,
        skillName,
        expiryDate,
        documentHash: ipfsUpload.documentHash,
        documentUrl: localDocUrl,
        ipfsHash: ipfsUpload.cid,
        qrCodeUrl,
        status: fraudResult.level === "HIGH" ? "ISSUED" : "ACTIVE", // Suspend auto-activation if fraud detected
        blockchainTx: blockchainResult.txHash,
        blockchainNetwork: blockchainResult.network,
        aiVerifiedScore: aiResult.aiScore,
        aiVerifiedDetails: JSON.stringify(aiResult),
        fraudRiskScore: fraudResult.score,
        fraudRiskDetails: JSON.stringify(fraudResult),
      },
    });

    // 8. Auto-populate/update Skill in candidate profile
    if (recipientUser && recipientUser.profile) {
      // Check if skill already exists
      const existingSkill = await prisma.skill.findFirst({
        where: {
          profileId: recipientUser.profile.id,
          name: { equals: skillName },
        },
      });

      // Calculate confidence score:
      // Base on blockchain receipt, AI authenticity, and issuer verification state
      let confidenceScore = 60;
      if (blockchainResult.success) confidenceScore += 10;
      if (aiResult.aiScore > 85) confidenceScore += 10;
      if (issuerUser.issuer.isVerified) confidenceScore += 11; // Max 91% as in the prompt example!

      const evidenceItem = {
        type: "Certificate",
        title: skillName,
        issuer: issuerUser.issuer.name,
        credentialId,
        ipfsCID: ipfsUpload.cid,
        txHash: blockchainResult.txHash,
        verified: true,
      };

      if (existingSkill) {
        const currentEvidence = JSON.parse(existingSkill.evidenceSources || "[]");
        currentEvidence.push(evidenceItem);

        await prisma.skill.update({
          where: { id: existingSkill.id },
          data: {
            confidenceScore: Math.max(existingSkill.confidenceScore, confidenceScore),
            evidenceSources: JSON.stringify(currentEvidence),
          },
        });
      } else {
        await prisma.skill.create({
          data: {
            profileId: recipientUser.profile.id,
            name: skillName,
            confidenceScore,
            evidenceSources: JSON.stringify([evidenceItem]),
          },
        });
      }
    }

    // Log action audit
    await prisma.auditLog.create({
      data: {
        userId: issuerUser.id,
        action: "ISSUE_CREDENTIAL",
        details: `Issued credential ${credentialId} to ${recipientWallet} for skill ${skillName}`,
      },
    });

    return NextResponse.json({
      success: true,
      credential,
      blockchain: blockchainResult,
      aiAnalysis: aiResult,
      fraud: fraudResult,
    });
  } catch (error: any) {
    console.error("Issuance API error:", error);
    return NextResponse.json(
      { error: "Internal Server Error", details: error.message },
      { status: 500 }
    );
  }
}

// Helpers
import fs from "fs";
import path from "path";
