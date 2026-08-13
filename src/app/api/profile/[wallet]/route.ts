import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ wallet: string }> }
) {
  try {
    const { wallet } = await params;

    if (!wallet) {
      return NextResponse.json({ error: "Wallet address required" }, { status: 400 });
    }

    const user = await prisma.user.findUnique({
      where: { walletAddress: wallet },
      include: {
        profile: {
          include: {
            skills: true,
            projects: true,
            experiences: true,
          },
        },
        issuer: true,
      },
    });

    if (!user) {
      return NextResponse.json({ error: "Profile not found" }, { status: 404 });
    }

    // Retrieve credentials issued to this wallet address
    const credentials = await prisma.credential.findMany({
      where: { recipientWallet: wallet },
      include: { issuer: true },
      orderBy: { createdAt: "desc" },
    });

    // Compute live reputation score based on signals:
    // - Base: 50
    // - Verified credentials: +8 each (max 40)
    // - Verified skills: +4 each (max 20)
    // - Projects: +5 each (max 20)
    // - Trust factor (verified issuers): +10 if any credential issued by verified organization (max 10)
    // - Expired/Revoked penalty: -15
    let calculatedReputation = 50;
    
    const activeVerifiedCreds = credentials.filter(c => c.status === "ACTIVE" || c.status === "VERIFIED");
    const revokedOrExpiredCreds = credentials.filter(c => c.status === "REVOKED" || c.status === "EXPIRED");

    calculatedReputation += activeVerifiedCreds.length * 8;
    
    if (user.profile) {
      const verifiedSkillsCount = user.profile.skills.filter(s => s.confidenceScore > 75).length;
      calculatedReputation += verifiedSkillsCount * 4;

      const verifiedProjectsCount = user.profile.projects.filter(p => p.verified).length;
      calculatedReputation += verifiedProjectsCount * 5;

      const hasVerifiedIssuer = activeVerifiedCreds.some(c => c.issuer.isVerified);
      if (hasVerifiedIssuer) {
        calculatedReputation += 10;
      }
    }

    calculatedReputation -= revokedOrExpiredCreds.length * 15;

    // Constrain score between 10 and 100
    const finalReputation = Math.max(10, Math.min(100, calculatedReputation));

    // Update DB with the computed reputation
    if (user.profile && user.profile.reputationScore !== finalReputation) {
      await prisma.profile.update({
        where: { id: user.profile.id },
        data: { reputationScore: finalReputation },
      });
    }

    return NextResponse.json({
      success: true,
      user: {
        walletAddress: user.walletAddress,
        role: user.role,
        createdAt: user.createdAt,
      },
      profile: user.profile ? {
        ...user.profile,
        reputationScore: finalReputation,
      } : null,
      issuer: user.issuer,
      credentials,
    });
  } catch (error: any) {
    console.error("Profile retrieval error:", error);
    return NextResponse.json(
      { error: "Internal Server Error", details: error.message },
      { status: 500 }
    );
  }
}

// Support updating profile info
export async function PUT(
  request: Request,
  { params }: { params: Promise<{ wallet: string }> }
) {
  try {
    const { wallet } = await params;
    const { name, headline, bio, location, visibility } = await request.json();

    const user = await prisma.user.findUnique({
      where: { walletAddress: wallet },
      include: { profile: true },
    });

    if (!user || !user.profile) {
      return NextResponse.json({ error: "Profile not found" }, { status: 404 });
    }

    const updatedProfile = await prisma.profile.update({
      where: { id: user.profile.id },
      data: {
        name: name !== undefined ? name : user.profile.name,
        headline: headline !== undefined ? headline : user.profile.headline,
        bio: bio !== undefined ? bio : user.profile.bio,
        location: location !== undefined ? location : user.profile.location,
        visibility: visibility !== undefined ? visibility : user.profile.visibility,
      },
    });

    // Also update Issuer record name if exists
    if (user.role === "ISSUER") {
      await prisma.issuer.updateMany({
        where: { userId: user.id },
        data: { name: updatedProfile.name },
      });
    }

    return NextResponse.json({ success: true, profile: updatedProfile });
  } catch (error: any) {
    console.error("Profile update error:", error);
    return NextResponse.json(
      { error: "Internal Server Error", details: error.message },
      { status: 500 }
    );
  }
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ wallet: string }> }
) {
  try {
    const { wallet } = await params;
    const body = await request.json();
    const { type } = body;

    const user = await prisma.user.findUnique({
      where: { walletAddress: wallet },
      include: { profile: true },
    });

    if (!user || !user.profile) {
      return NextResponse.json({ error: "Profile not found" }, { status: 404 });
    }

    if (type === "SKILL") {
      const { name, evidence } = body;
      const evidenceList = evidence ? [{ type: "URL", url: evidence, verified: false }] : [];
      
      const skill = await prisma.skill.create({
        data: {
          profileId: user.profile.id,
          name,
          confidenceScore: 30, // Self claims start at 30% confidence
          evidenceSources: JSON.stringify(evidenceList),
        },
      });

      await prisma.auditLog.create({
        data: {
          userId: user.id,
          action: "ADD_SKILL_CLAIM",
          details: `Added self-claimed skill ${name}`,
        },
      });

      return NextResponse.json({ success: true, skill });
    }

    if (type === "PROJECT") {
      const { name, description, url, githubUrl } = body;
      const project = await prisma.project.create({
        data: {
          profileId: user.profile.id,
          name,
          description,
          url,
          githubUrl,
          verified: false, // Wait for validation / github check
        },
      });

      await prisma.auditLog.create({
        data: {
          userId: user.id,
          action: "ADD_PROJECT_LOG",
          details: `Added project log ${name}`,
        },
      });

      return NextResponse.json({ success: true, project });
    }

    if (type === "EXPERIENCE") {
      const { company, role, description, startDate } = body;
      const experience = await prisma.experience.create({
        data: {
          profileId: user.profile.id,
          company,
          role,
          description,
          startDate: new Date(startDate),
          verified: false,
        },
      });

      await prisma.auditLog.create({
        data: {
          userId: user.id,
          action: "ADD_EXPERIENCE_LOG",
          details: `Added experience log ${role} at ${company}`,
        },
      });

      return NextResponse.json({ success: true, experience });
    }

    return NextResponse.json({ error: "Invalid type parameter" }, { status: 400 });
  } catch (error: any) {
    console.error("Profile POST error:", error);
    return NextResponse.json(
      { error: "Internal Server Error", details: error.message },
      { status: 500 }
    );
  }
}

