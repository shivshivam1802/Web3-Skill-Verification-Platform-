import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    if (!id) {
      return NextResponse.json({ error: "Credential ID required" }, { status: 400 });
    }

    // Try to find by UUID or human-readable credentialId (e.g. SKILL-2026-...)
    const credential = await prisma.credential.findFirst({
      where: {
        OR: [
          { id },
          { credentialId: id },
        ],
      },
      include: {
        issuer: true,
      },
    });

    if (!credential) {
      return NextResponse.json({ error: "Credential not found" }, { status: 404 });
    }

    return NextResponse.json({ success: true, credential });
  } catch (error: any) {
    console.error("Fetch specific credential error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
