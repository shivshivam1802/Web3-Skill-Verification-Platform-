import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function POST(request: Request) {
  try {
    const { walletAddress, role, name } = await request.json();

    if (!walletAddress || !role || !name) {
      return NextResponse.json(
        { error: "Missing required parameters" },
        { status: 400 }
      );
    }

    // Upsert User
    const user = await prisma.user.upsert({
      where: { walletAddress },
      update: { role },
      create: { walletAddress, role },
    });

    // Upsert Profile
    const profile = await prisma.profile.upsert({
      where: { userId: user.id },
      update: { name },
      create: {
        userId: user.id,
        name,
        headline: role === "STUDENT" ? "Web3 Professional" : `${role} Account`,
        bio: `Professional profile connected via wallet ${walletAddress.substring(0, 6)}...`,
        reputationScore: role === "STUDENT" ? 50 : 0, // Default student score
      },
    });

    // If role is ISSUER, create corresponding Issuer record
    if (role === "ISSUER") {
      await prisma.issuer.upsert({
        where: { userId: user.id },
        update: { name },
        create: {
          userId: user.id,
          name,
          isVerified: true, // Auto-verify demo organizations for UI ease
          type: name.includes("University") ? "UNIVERSITY" : "TRAINING_INSTITUTE",
          website: `https://${name.toLowerCase().replace(/[^a-z0-9]/g, "")}.edu`,
        },
      });
    }

    // Log login audit
    await prisma.auditLog.create({
      data: {
        userId: user.id,
        action: "WALLET_LOGIN",
        details: `Connected with role ${role}`,
      },
    });

    return NextResponse.json({ success: true, user, profile });
  } catch (error: any) {
    console.error("Auth wallet API error:", error);
    return NextResponse.json(
      { error: "Internal Server Error", details: error.message },
      { status: 500 }
    );
  }
}
