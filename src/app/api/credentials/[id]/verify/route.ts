import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const { verifierWallet } = await request.json().catch(() => ({ verifierWallet: null }));

    if (!id) {
      return NextResponse.json({ error: "Credential ID required" }, { status: 400 });
    }

    const credential = await prisma.credential.findFirst({
      where: {
        OR: [
          { id },
          { credentialId: id },
        ],
      },
    });

    if (!credential) {
      return NextResponse.json({ error: "Credential not found" }, { status: 404 });
    }

    // Determine status logic (e.g. check if expired)
    let verificationStatus = "SUCCESS";
    let message = "Credential successfully verified.";

    if (credential.status === "REVOKED") {
      verificationStatus = "FAILED";
      message = "This credential was explicitly revoked by the issuer.";
    } else if (credential.expiryDate && new Date() > credential.expiryDate) {
      verificationStatus = "FAILED";
      message = "This credential has expired.";
    }

    // Capture headers for log
    const ipAddress = request.headers.get("x-forwarded-for") || "127.0.0.1";
    const userAgent = request.headers.get("user-agent") || "Unknown Browser";

    // Log the verification check
    await prisma.verificationLog.create({
      data: {
        credentialId: credential.id,
        verifierWallet,
        status: verificationStatus,
        ipAddress,
        userAgent,
      },
    });

    // Also update credential status to VERIFIED if currently ACTIVE and verify check is successful
    if (credential.status === "ACTIVE" && verificationStatus === "SUCCESS") {
      await prisma.credential.update({
        where: { id: credential.id },
        data: { status: "VERIFIED" },
      });
      credential.status = "VERIFIED";
    }

    return NextResponse.json({
      success: verificationStatus === "SUCCESS",
      message,
      credentialStatus: credential.status,
      lastCheck: new Date(),
    });
  } catch (error: any) {
    console.error("Verification API error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
