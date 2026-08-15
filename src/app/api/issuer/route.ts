import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function GET() {
  try {
    const issuers = await prisma.issuer.findMany({
      include: {
        user: true,
      },
      orderBy: { name: "asc" },
    });

    return NextResponse.json({ success: true, issuers });
  } catch (error: any) {
    console.error("Fetch issuers error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const { userId, name, logo, website, description, type } = await request.json();

    if (!userId || !name) {
      return NextResponse.json({ error: "User ID and name required" }, { status: 400 });
    }

    const issuer = await prisma.issuer.upsert({
      where: { userId },
      update: {
        name,
        logo,
        website,
        description,
        type,
      },
      create: {
        userId,
        name,
        logo,
        website,
        description,
        type,
        isVerified: false, // Wait for admin approval in real scenario
      },
    });

    return NextResponse.json({ success: true, issuer });
  } catch (error: any) {
    console.error("Issuer update error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

// Route to manage staff
export async function PUT(request: Request) {
  try {
    const { issuerId, staffWallets } = await request.json();

    if (!issuerId || !Array.isArray(staffWallets)) {
      return NextResponse.json({ error: "Issuer ID and staff wallets array required" }, { status: 400 });
    }

    const updatedIssuer = await prisma.issuer.update({
      where: { id: issuerId },
      data: {
        authorizedStaff: JSON.stringify(staffWallets),
      },
    });

    return NextResponse.json({ success: true, issuer: updatedIssuer });
  } catch (error: any) {
    console.error("Issuer staff update error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
