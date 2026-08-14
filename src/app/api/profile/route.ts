import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function GET() {
  try {
    const students = await prisma.user.findMany({
      where: { role: "STUDENT" },
      include: {
        profile: {
          include: {
            skills: true,
            projects: true,
            experiences: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    // Flatten user structure for simple UI binding
    const profiles = students
      .filter((s) => s.profile !== null)
      .map((s) => ({
        id: s.profile!.id,
        name: s.profile!.name,
        headline: s.profile!.headline,
        bio: s.profile!.bio,
        avatar: s.profile!.avatar,
        location: s.profile!.location,
        visibility: s.profile!.visibility,
        reputationScore: s.profile!.reputationScore,
        skills: s.profile!.skills,
        projects: s.profile!.projects,
        experiences: s.profile!.experiences,
        user: {
          walletAddress: s.walletAddress,
          createdAt: s.createdAt,
        },
      }));

    // Return public visibility profiles only (visibility != PRIVATE)
    const publicProfiles = profiles.filter((p) => p.visibility !== "PRIVATE");

    return NextResponse.json({ success: true, profiles: publicProfiles });
  } catch (error: any) {
    console.error("List profiles error:", error);
    return NextResponse.json({ error: "Internal Server Error", details: error.message }, { status: 500 });
  }
}
