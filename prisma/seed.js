const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();

async function main() {
  console.log("Seeding database...");

  // Clear existing data
  await prisma.auditLog.deleteMany({});
  await prisma.verificationLog.deleteMany({});
  await prisma.credential.deleteMany({});
  await prisma.issuer.deleteMany({});
  await prisma.skill.deleteMany({});
  await prisma.project.deleteMany({});
  await prisma.experience.deleteMany({});
  await prisma.profile.deleteMany({});
  await prisma.user.deleteMany({});

  // 1. Create Demo Issuers Users
  const issuersData = [
    { name: "Web3 Academy", wallet: "0x70997970C51812dc3A010C7d01b50e0d17dc79C8", type: "UNIVERSITY" },
    { name: "TechNova University", wallet: "0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC", type: "UNIVERSITY" },
    { name: "BlockLabs", wallet: "0x90F79bf6EB2c4f870365E785982E1f101E93b906", type: "COMPANY" },
    { name: "ChainSkill Institute", wallet: "0x15d34AAf54a67C681c28c85C9e31d45C89F3f631", type: "TRAINING_INSTITUTE" },
    { name: "FutureCode Academy", wallet: "0x25D11B1B4764b85c986968037B5C89F3f6311A2b", type: "TRAINING_INSTITUTE" },
  ];

  const issuerRecords = [];
  for (const item of issuersData) {
    const user = await prisma.user.create({
      data: {
        walletAddress: item.wallet,
        role: "ISSUER",
      },
    });

    const profile = await prisma.profile.create({
      data: {
        userId: user.id,
        name: item.name,
        headline: `${item.name} Authorized Account`,
        bio: `${item.name} is a leading educational and certification partner.`,
      },
    });

    const issuer = await prisma.issuer.create({
      data: {
        userId: user.id,
        name: item.name,
        logo: `/${item.name.toLowerCase().replace(/[^a-z]/g, "")}_logo.png`,
        website: `https://${item.name.toLowerCase().replace(/[^a-z]/g, "")}.org`,
        isVerified: true,
        type: item.type,
      },
    });
    issuerRecords.push(issuer);
  }

  // 2. Create Demo Admin User
  await prisma.user.create({
    data: {
      walletAddress: "0xcd3B766CCDd6AE471122b575853c8466e3b9c264",
      role: "ADMIN",
      profile: {
        create: {
          name: "Super Admin",
          headline: "Platform Operations Manager",
          bio: "Authorized platform operator for AuraVerify.",
        },
      },
    },
  });

  // 3. Create Student (Alex Rivera)
  const studentUser = await prisma.user.create({
    data: {
      walletAddress: "0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266", // Account 0
      role: "STUDENT",
    },
  });

  const studentProfile = await prisma.profile.create({
    data: {
      userId: studentUser.id,
      name: "Alex Rivera",
      headline: "Smart Contract Engineer & Full-Stack Developer",
      bio: "Passionate about decentralized systems, smart contracts security audit, and interactive Web3 frontends.",
      location: "San Francisco, CA (Remote)",
      reputationScore: 87, // Initial seed score matching landing page demo
    },
  });

  // 4. Create Skills
  const soliditySkill = await prisma.skill.create({
    data: {
      profileId: studentProfile.id,
      name: "Solidity",
      confidenceScore: 91,
      evidenceSources: JSON.stringify([
        {
          type: "Certificate",
          title: "Solidity Development Masterclass",
          issuer: "Web3 Academy",
          credentialId: "SKILL-2026-DEMO",
          verified: true,
        },
        {
          type: "GitHub Project",
          title: "AuraVerify Protocol Registry",
          url: "https://github.com/alexrivera/web3-verif-contracts",
          verified: true,
        },
      ]),
    },
  });

  await prisma.skill.create({
    data: {
      profileId: studentProfile.id,
      name: "React",
      confidenceScore: 85,
      evidenceSources: JSON.stringify([
        {
          type: "Certificate",
          title: "Advanced Next.js Frontend Architectures",
          issuer: "TechNova University",
          credentialId: "SKILL-2026-REACT",
          verified: true,
        },
      ]),
    },
  });

  // 5. Create Experiences & Projects
  await prisma.experience.create({
    data: {
      profileId: studentProfile.id,
      company: "BlockLabs",
      role: "Junior Blockchain Engineer",
      startDate: new Date("2025-01-15"),
      description: "Implemented smart contract verification components and tested on-chain workflows.",
      verified: true,
    },
  });

  await prisma.project.create({
    data: {
      profileId: studentProfile.id,
      name: "Verification Protocol Registry",
      description: "A decentralized smart contract index for managing student certificate credentials.",
      githubUrl: "https://github.com/alexrivera/verification-protocol",
      verified: true,
    },
  });

  // 6. Create Demo Credentials
  // Demo 1: Solidity Development (SKILL-2026-DEMO)
  const web3AcademyIssuer = issuerRecords[0];
  const demoDocHash = "0x82f9a12c451b65e903a4b6cdcf9e281da0d10c22e56cf90234aefdcd48109ca3";
  const demoCid = "bafybeihashsoliditydemocid2026x7y";
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  
  await prisma.credential.create({
    data: {
      credentialId: "SKILL-2026-DEMO",
      recipientWallet: studentUser.walletAddress,
      issuerId: web3AcademyIssuer.id,
      skillName: "Solidity",
      documentHash: demoDocHash,
      documentUrl: "/uploads/demo-certificate.png",
      ipfsHash: demoCid,
      qrCodeUrl: `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(`${appUrl}/verify/SKILL-2026-DEMO`)}`,
      status: "ACTIVE",
      blockchainTx: "0xbc18e0d583bf4d8eb34a9efdf2025b394142f36d1012ab68cfc4015bcda79ca2",
      blockchainNetwork: "Base",
      aiVerifiedScore: 96,
      aiVerifiedDetails: JSON.stringify({
        aiScore: 96,
        authenticity: "High",
        issuerDetected: "Web3 Academy",
        certificateNumber: "CERT-82931",
        nameMatchPercent: 100,
        tamperingRisk: "Low",
        riskDetails: ["No formatting inconsistencies detected.", "Authorized signature matches official register."],
        extractedName: "Alex Rivera",
        extractedCourse: "Solidity Smart Contract Development",
        extractedDate: "August 20, 2026",
      }),
      fraudRiskScore: 10,
      fraudRiskDetails: JSON.stringify({
        score: 10,
        level: "LOW",
        reasons: ["No major discrepancies found in file metadata.", "Issuer address matches verified registries."],
      }),
    },
  });

  // Write mock PDF/PNG mockup files into public/uploads and public/ipfs directories
  const fs = require("fs");
  const path = require("path");
  
  const uploadDir = path.join(process.cwd(), "public", "uploads");
  const ipfsDir = path.join(process.cwd(), "public", "ipfs");
  
  if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });
  if (!fs.existsSync(ipfsDir)) fs.mkdirSync(ipfsDir, { recursive: true });
  
  // Dummy files
  fs.writeFileSync(path.join(uploadDir, "demo-certificate.png"), "dummy-content");
  fs.writeFileSync(path.join(ipfsDir, `${demoCid}.json`), JSON.stringify({
    credentialId: "SKILL-2026-DEMO",
    recipientWallet: studentUser.walletAddress,
    issuerName: "Web3 Academy",
    issuerWallet: web3AcademyIssuer.userId,
    skillName: "Solidity",
    documentHash: demoDocHash,
    issueDate: new Date().toISOString(),
    aiScore: 96
  }, null, 2));

  console.log("Database seeded successfully!");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
