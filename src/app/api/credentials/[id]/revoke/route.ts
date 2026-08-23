import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { revokeCredentialOnChain } from "@/lib/blockchain";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const { issuerWallet, reason } = await request.json();

    if (!id || !issuerWallet) {
      return NextResponse.json(
        { error: "Missing parameters (credential ID, issuer wallet address)" },
        { status: 400 }
      );
    }

    const credential = await prisma.credential.findFirst({
      where: {
        OR: [
          { id },
          { credentialId: id },
        ],
      },
      include: {
        issuer: {
          include: {
            user: true,
          },
        },
      },
    });

    if (!credential) {
      return NextResponse.json({ error: "Credential not found" }, { status: 404 });
    }

    // Verify authorized issuer (either owner of contract, organization account, or authorized staff)
    const isIssuerOwner = credential.issuer.user.walletAddress === issuerWallet;
    const staffArray = JSON.parse(credential.issuer.authorizedStaff || "[]");
    const isStaff = staffArray.includes(issuerWallet);

    if (!isIssuerOwner && !isStaff) {
      return NextResponse.json(
        { error: "Not authorized to revoke this credential." },
        { status: 403 }
      );
    }

    // 1. Submit on-chain revocation simulation
    const blockchainResult = await revokeCredentialOnChain(credential.credentialId, reason || "Revoked by issuer");

    // 2. Update status in database
    const updatedCredential = await prisma.credential.update({
      where: { id: credential.id },
      data: {
        status: "REVOKED",
        blockchainTx: blockchainResult.txHash, // Update TX with revocation tx
      },
    });

    // 3. Recalculate skill confidence scores for the recipient
    const recipientUser = await prisma.user.findUnique({
      where: { walletAddress: credential.recipientWallet },
      include: { profile: true },
    });

    if (recipientUser && recipientUser.profile) {
      const targetSkill = await prisma.skill.findFirst({
        where: {
          profileId: recipientUser.profile.id,
          name: credential.skillName,
        },
      });

      if (targetSkill) {
        // Decrease confidence score due to revocation
        const newScore = Math.max(10, targetSkill.confidenceScore - 40);
        
        // Remove from evidence sources or mark as revoked
        const currentEvidence = JSON.parse(targetSkill.evidenceSources || "[]");
        const updatedEvidence = currentEvidence.map((e: any) => {
          if (e.credentialId === credential.credentialId) {
            return { ...e, verified: false, status: "REVOKED" };
          }
          return e;
        });

        await prisma.skill.update({
          where: { id: targetSkill.id },
          data: {
            confidenceScore: newScore,
            evidenceSources: JSON.stringify(updatedEvidence),
          },
        });
      }
    }

    // Log audit
    await prisma.auditLog.create({
      data: {
        userId: credential.issuer.userId,
        action: "REVOKE_CREDENTIAL",
        details: `Revoked credential ${credential.credentialId}. Reason: ${reason || "None given"}`,
      },
    });

    return NextResponse.json({
      success: true,
      credential: updatedCredential,
      blockchain: blockchainResult,
    });
  } catch (error: any) {
    console.error("Revocation API error:", error);
    return NextResponse.json(
      { error: "Internal Server Error", details: error.message },
      { status: 500 }
    );
  }
}
