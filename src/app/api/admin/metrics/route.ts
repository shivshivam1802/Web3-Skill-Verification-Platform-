import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function GET() {
  try {
    // 1. Calculate general numbers
    const totalUsers = await prisma.user.count();
    const studentCount = await prisma.user.count({ where: { role: "STUDENT" } });
    const issuerCount = await prisma.user.count({ where: { role: "ISSUER" } });
    const employerCount = await prisma.user.count({ where: { role: "EMPLOYER" } });

    const totalCredentials = await prisma.credential.count();
    const activeCredentials = await prisma.credential.count({ where: { status: "ACTIVE" } });
    const verifiedCredentials = await prisma.credential.count({ where: { status: "VERIFIED" } });
    const revokedCredentials = await prisma.credential.count({ where: { status: "REVOKED" } });
    const expiredCredentials = await prisma.credential.count({ where: { status: "EXPIRED" } });

    // Suspicious credentials (risk score >= 40)
    const suspiciousCredentialsCount = await prisma.credential.count({
      where: {
        fraudRiskScore: { gte: 40 },
      },
    });

    // 2. Retrieve recent audit logs
    const auditLogs = await prisma.auditLog.findMany({
      take: 20,
      orderBy: { createdAt: "desc" },
      include: {
        user: {
          select: {
            walletAddress: true,
            role: true,
          },
        },
      },
    });

    // 3. Retrieve recent verification logs
    const verificationLogs = await prisma.verificationLog.findMany({
      take: 20,
      orderBy: { verifiedAt: "desc" },
      include: {
        credential: {
          select: {
            credentialId: true,
            skillName: true,
            recipientWallet: true,
          },
        },
      },
    });

    // 4. Retrieve suspicious credentials detailed list
    const suspiciousCredentials = await prisma.credential.findMany({
      where: {
        fraudRiskScore: { gte: 40 },
      },
      include: {
        issuer: true,
      },
      orderBy: { fraudRiskScore: "desc" },
    });

    // 5. Retrive issuers approval requests (where isVerified = false)
    const pendingIssuers = await prisma.issuer.findMany({
      where: { isVerified: false },
      include: {
        user: true,
      },
    });

    return NextResponse.json({
      success: true,
      stats: {
        users: {
          total: totalUsers,
          students: studentCount,
          issuers: issuerCount,
          employers: employerCount,
        },
        credentials: {
          total: totalCredentials,
          active: activeCredentials,
          verified: verifiedCredentials,
          revoked: revokedCredentials,
          expired: expiredCredentials,
          suspicious: suspiciousCredentialsCount,
        },
      },
      auditLogs,
      verificationLogs,
      suspiciousCredentials,
      pendingIssuers,
    });
  } catch (error: any) {
    console.error("Admin metrics API error:", error);
    return NextResponse.json({ error: "Internal Server Error", details: error.message }, { status: 500 });
  }
}

// Support admin actions: Approve Issuer or Revoke credential
export async function POST(request: Request) {
  try {
    const { action, targetId } = await request.json();

    if (!action || !targetId) {
      return NextResponse.json({ error: "Action and target ID required" }, { status: 400 });
    }

    if (action === "APPROVE_ISSUER") {
      const issuer = await prisma.issuer.update({
        where: { id: targetId },
        data: { isVerified: true },
      });

      await prisma.auditLog.create({
        data: {
          action: "ADMIN_APPROVE_ISSUER",
          details: `Approved issuer organization ${issuer.name}`,
        },
      });

      return NextResponse.json({ success: true, issuer });
    }

    if (action === "REJECT_ISSUER") {
      const issuer = await prisma.issuer.delete({
        where: { id: targetId },
      });

      await prisma.auditLog.create({
        data: {
          action: "ADMIN_REJECT_ISSUER",
          details: `Deleted/Rejected issuer organization ${issuer.name}`,
        },
      });

      return NextResponse.json({ success: true });
    }

    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  } catch (error: any) {
    console.error("Admin POST action error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
