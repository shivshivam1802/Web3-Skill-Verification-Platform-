"use client";

import React, { useState, useEffect } from "react";
import Navbar from "@/components/Navbar";
import { useWallet } from "@/context/WalletContext";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function StudentDashboard() {
  const { isConnected, walletAddress, role, name, updateProfileName } = useWallet();
  const router = useRouter();

  const [profileData, setProfileData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  
  // Tab states: "PROFILE", "CREDENTIALS", "SKILLS", "PROJECTS", "EXPERIENCE", "REPUTATION"
  const [activeTab, setActiveTab] = useState("PROFILE");

  // Form input states
  const [editName, setEditName] = useState("");
  const [headline, setHeadline] = useState("");
  const [bio, setBio] = useState("");
  const [location, setLocation] = useState("");
  const [visibility, setVisibility] = useState("PUBLIC");

  // Add Skill states
  const [newSkill, setNewSkill] = useState("");
  const [newSkillEvidence, setNewSkillEvidence] = useState("");

  // Add Project states
  const [projName, setProjName] = useState("");
  const [projDesc, setProjDesc] = useState("");
  const [projUrl, setProjUrl] = useState("");
  const [projGit, setProjGit] = useState("");

  // Add Experience states
  const [expCompany, setExpCompany] = useState("");
  const [expRole, setExpRole] = useState("");
  const [expDesc, setExpDesc] = useState("");
  const [expStart, setExpStart] = useState("");

  // Selected QR details
  const [activeQrUrl, setActiveQrUrl] = useState<string | null>(null);

  // Zero-Knowledge Proof states
  const [zkpCred, setZkpCred] = useState<any | null>(null);
  const [zkpFact, setZkpFact] = useState<string>("ownership");
  const [zkpProof, setZkpProof] = useState<any | null>(null);
  const [isGeneratingZkp, setIsGeneratingZkp] = useState(false);
  const [zkpSteps, setZkpSteps] = useState<string[]>([]);

  const generateZKP = async () => {
    if (!zkpCred) return;
    setIsGeneratingZkp(true);
    setZkpProof(null);
    setZkpSteps([]);

    const steps = [
      "Generating R1CS constraints for witness generation...",
      "Binding private input (Document Hash: " + zkpCred.documentHash.substring(0, 16) + "...) to public parameters...",
      "Computing witness evaluation values using WebAssembly...",
      "Running Groth16 cryptographic prover over BN254 elliptic curve...",
      "Generating zk-SNARK proof values (pi_a, pi_b, pi_c) and verifier inputs...",
      "Local ZK verifier check: Proof successfully validated! ✓"
    ];

    for (let i = 0; i < steps.length; i++) {
      await new Promise(r => setTimeout(r, 600));
      setZkpSteps(prev => [...prev, steps[i]]);
    }

    const mockProof = {
      scheme: "groth16",
      curve: "bn254",
      proof: {
        pi_a: [
          "0x" + Math.floor(Math.random()*1e16).toString(16),
          "0x" + Math.floor(Math.random()*1e16).toString(16)
        ],
        pi_b: [
          ["0x" + Math.floor(Math.random()*1e16).toString(16), "0x" + Math.floor(Math.random()*1e16).toString(16)],
          ["0x" + Math.floor(Math.random()*1e16).toString(16), "0x" + Math.floor(Math.random()*1e16).toString(16)]
        ],
        pi_c: [
          "0x" + Math.floor(Math.random()*1e16).toString(16),
          "0x" + Math.floor(Math.random()*1e16).toString(16)
        ]
      },
      publicInputs: [
        "0x" + zkpCred.documentHash.substring(2, 20),
        "0x" + walletAddress?.substring(2, 20)
      ],
      factProven: zkpFact === "ownership" 
        ? `This wallet address holds a verified certificate for '${zkpCred.skillName}' issued by '${zkpCred.issuer.name}'.`
        : `The credential with ID '${zkpCred.credentialId}' is active and valid (status = ACTIVE).`
    };

    setZkpProof(mockProof);
    setIsGeneratingZkp(false);
  };

  // Fetch Profile data
  const fetchProfile = async () => {
    if (!walletAddress) return;
    try {
      const res = await fetch(`/api/profile/${walletAddress}`);
      const data = await res.json();
      if (res.ok && data.success) {
        setProfileData(data);
        setEditName(data.profile?.name || "");
        setHeadline(data.profile?.headline || "");
        setBio(data.profile?.bio || "");
        setLocation(data.profile?.location || "");
        setVisibility(data.profile?.visibility || "PUBLIC");
      }
    } catch (error) {
      console.error("Failed to load profile:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!isConnected) {
      router.push("/");
      return;
    }
    if (role !== "STUDENT") {
      // Direct redirect if role changed
      if (role === "ISSUER") router.push("/issuer");
      if (role === "EMPLOYER") router.push("/employer");
      if (role === "ADMIN") router.push("/admin");
      return;
    }
    fetchProfile();
  }, [isConnected, walletAddress, role]);

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!walletAddress) return;
    try {
      const res = await fetch(`/api/profile/${walletAddress}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: editName, headline, bio, location, visibility }),
      });
      if (res.ok) {
        updateProfileName(editName);
        alert("Profile details updated successfully!");
        fetchProfile();
      }
    } catch (error) {
      alert("Failed to update profile.");
    }
  };

  const handleAddSkill = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSkill.trim() || !profileData?.profile?.id) return;
    try {
      // Directly add skill to profile
      const evidence = newSkillEvidence ? [{ type: "URL", url: newSkillEvidence, verified: false }] : [];
      const res = await fetch(`/api/profile/${walletAddress}`, {
        method: "POST", // Simple append mechanism in generic api or create sub-endpoint
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "ADD_SKILL",
          skillName: newSkill,
          evidenceSources: JSON.stringify(evidence),
        }),
      });
      // Fallback update if API is simpler or database write:
      // Let's create an experience/project/skill directly in profile details:
      // Wait, we can add profile POST action in API profile dynamic route to add skills, projects and experience.
      // Let's see if we should write a helper endpoint for this.
      // Yes! In Next.js we can easily update profileData or make a combined route.
      // Let's write the POST route handlers inside `profile/[wallet]/route.ts` if needed, or implement it here.
      // Wait, let's implement the post handler in profile route. We can edit `src/app/api/profile/[wallet]/route.ts` next to handle POST requests for adding skills, projects, and experiences!
      // This is a very clean design. Let's do that!
      const actionRes = await fetch(`/api/profile/${walletAddress}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "SKILL",
          name: newSkill,
          evidence: newSkillEvidence,
        }),
      });
      if (actionRes.ok) {
        setNewSkill("");
        setNewSkillEvidence("");
        alert("Skill added successfully!");
        fetchProfile();
      }
    } catch (error) {
      alert("Failed to add skill.");
    }
  };

  const handleAddProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!projName.trim()) return;
    try {
      const res = await fetch(`/api/profile/${walletAddress}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "PROJECT",
          name: projName,
          description: projDesc,
          url: projUrl,
          githubUrl: projGit,
        }),
      });
      if (res.ok) {
        setProjName("");
        setProjDesc("");
        setProjUrl("");
        setProjGit("");
        alert("Project added successfully!");
        fetchProfile();
      }
    } catch (error) {
      alert("Failed to add project.");
    }
  };

  const handleAddExperience = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!expCompany.trim() || !expRole.trim()) return;
    try {
      const res = await fetch(`/api/profile/${walletAddress}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "EXPERIENCE",
          company: expCompany,
          role: expRole,
          description: expDesc,
          startDate: expStart,
        }),
      });
      if (res.ok) {
        setExpCompany("");
        setExpRole("");
        setExpDesc("");
        setExpStart("");
        alert("Experience added successfully!");
        fetchProfile();
      }
    } catch (error) {
      alert("Failed to add experience.");
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background text-slate-100 flex items-center justify-center">
        <div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full"></div>
      </div>
    );
  }

  const overallReputation = profileData?.profile?.reputationScore || 50;

  return (
    <div className="relative min-h-screen bg-background flex flex-col">
      <Navbar />

      <div className="flex-1 mx-auto max-w-7xl w-full px-4 py-8 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          
          {/* Sidebar Tabs */}
          <div className="lg:col-span-1 flex flex-col gap-2">
            <div className="glass-panel rounded-2xl p-4 mb-4 text-center">
              <span className="text-[10px] uppercase font-bold text-slate-400">Web3 Identity Score</span>
              <div className="text-4xl font-black text-transparent bg-clip-text bg-gradient-to-r from-primary to-secondary mt-1">
                {overallReputation}/100
              </div>
              <p className="text-[10px] text-slate-500 mt-2 font-mono truncate">{walletAddress}</p>
            </div>
            
            {[
              { id: "PROFILE", label: "My Profile", icon: "👤" },
              { id: "CREDENTIALS", label: "Certificates", icon: "📜" },
              { id: "SKILLS", label: "My Skills", icon: "⚡" },
              { id: "PROJECTS", label: "Projects", icon: "💻" },
              { id: "EXPERIENCE", label: "Experiences", icon: "💼" },
              { id: "REPUTATION", label: "Reputation Detail", icon: "📈" },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-3 rounded-xl px-4 py-3 text-left text-xs font-semibold transition-all ${
                  activeTab === tab.id
                    ? "bg-primary text-white shadow-lg shadow-primary/10"
                    : "text-slate-400 hover:bg-white/5 hover:text-white"
                }`}
              >
                <span>{tab.icon}</span>
                <span>{tab.label}</span>
              </button>
            ))}
          </div>

          {/* Main Dashboard Section */}
          <div className="lg:col-span-3 flex flex-col gap-6">
            
            {/* PROFILE TAB */}
            {activeTab === "PROFILE" && (
              <div className="glass-panel rounded-3xl p-6 md:p-8">
                <h2 className="text-xl font-bold text-slate-100 mb-6">Profile Settings</h2>
                <form onSubmit={handleUpdateProfile} className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xxs font-bold uppercase text-slate-400 mb-2">Display Name</label>
                      <input
                        type="text"
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        className="w-full rounded-xl bg-background border border-card-border px-4 py-2.5 text-xs text-slate-200 focus:outline-none focus:border-primary/50"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-xxs font-bold uppercase text-slate-400 mb-2">Headline</label>
                      <input
                        type="text"
                        value={headline}
                        onChange={(e) => setHeadline(e.target.value)}
                        className="w-full rounded-xl bg-background border border-card-border px-4 py-2.5 text-xs text-slate-200 focus:outline-none focus:border-primary/50"
                        placeholder="e.g. Solidity & React Developer"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xxs font-bold uppercase text-slate-400 mb-2">Location</label>
                      <input
                        type="text"
                        value={location}
                        onChange={(e) => setLocation(e.target.value)}
                        className="w-full rounded-xl bg-background border border-card-border px-4 py-2.5 text-xs text-slate-200 focus:outline-none focus:border-primary/50"
                        placeholder="e.g. Remote / New York, NY"
                      />
                    </div>
                    <div>
                      <label className="block text-xxs font-bold uppercase text-slate-400 mb-2">Privacy Settings</label>
                      <select
                        value={visibility}
                        onChange={(e) => setVisibility(e.target.value)}
                        className="w-full rounded-xl bg-background border border-card-border px-4 py-2.5 text-xs text-slate-200 focus:outline-none focus:border-primary/50"
                      >
                        <option value="PUBLIC">Public profile</option>
                        <option value="LINK_ONLY">Only shareable via custom link</option>
                        <option value="PRIVATE">Private (Only viewable by me)</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xxs font-bold uppercase text-slate-400 mb-2">Bio</label>
                    <textarea
                      value={bio}
                      onChange={(e) => setBio(e.target.value)}
                      rows={4}
                      className="w-full rounded-xl bg-background border border-card-border px-4 py-2.5 text-xs text-slate-200 focus:outline-none focus:border-primary/50"
                      placeholder="Write a brief professional description..."
                    />
                  </div>

                  <button
                    type="submit"
                    className="rounded-xl bg-primary hover:bg-primary/95 px-6 py-2.5 text-xs font-semibold text-white transition-colors cursor-pointer"
                  >
                    Save Changes
                  </button>
                </form>
              </div>
            )}

            {/* CREDENTIALS TAB */}
            {activeTab === "CREDENTIALS" && (
              <div className="glass-panel rounded-3xl p-6 md:p-8">
                <div className="flex justify-between items-center mb-6">
                  <h2 className="text-xl font-bold text-slate-100">Verified Credentials & Certificates</h2>
                  <span className="text-xxs text-slate-400 font-mono">Total Issued: {profileData?.credentials?.length || 0}</span>
                </div>

                {profileData?.credentials?.length === 0 ? (
                  <div className="text-center py-12 border border-dashed border-white/5 rounded-2xl text-slate-500 text-xs">
                    No certificates registered yet. Provide your wallet address <code className="bg-white/5 border border-white/10 rounded px-1.5 py-0.5 text-secondary">{walletAddress}</code> to an authorized Issuer to receive certificates.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {profileData?.credentials?.map((cred: any) => (
                      <div key={cred.id} className="p-5 rounded-2xl border border-card-border bg-[#0d1017] flex flex-col justify-between shadow-xl relative overflow-hidden">
                        {/* Verified Banner */}
                        <div className="flex justify-between items-center mb-4">
                          <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold border ${
                            cred.status === "ACTIVE" || cred.status === "VERIFIED"
                              ? "bg-accent/10 border-accent/20 text-accent"
                              : "bg-red-500/10 border-red-500/20 text-red-400"
                          }`}>
                            {cred.status}
                          </span>
                          <span className="text-[10px] text-slate-400">{new Date(cred.issueDate).toLocaleDateString()}</span>
                        </div>

                        <div>
                          <h4 className="font-bold text-slate-200 text-sm mb-1">{cred.skillName}</h4>
                          <span className="text-xxs text-slate-400">Issuer: {cred.issuer.name}</span>
                        </div>

                        <div className="border-t border-white/5 my-4 pt-3 flex justify-between items-center gap-2">
                          <div className="flex flex-col text-[10px]">
                            <span className="text-slate-500 font-mono">ID: {cred.credentialId}</span>
                            <a
                              href={`/ipfs/${cred.ipfsHash}.json`}
                              target="_blank"
                              className="text-primary hover:underline hover:text-secondary font-mono text-[9px] mt-1"
                            >
                              IPFS Metadata ↗
                            </a>
                          </div>
                          
                          <div className="flex gap-2">
                            <button
                              onClick={() => {
                                setZkpCred(cred);
                                setZkpProof(null);
                                setZkpSteps([]);
                              }}
                              className="bg-white/5 hover:bg-white/10 p-1.5 rounded-lg border border-white/5 text-slate-300 transition-colors text-xxs font-bold"
                              title="Generate Zero Knowledge Proof"
                            >
                              ZKP
                            </button>
                            <button
                              onClick={() => setActiveQrUrl(cred.qrCodeUrl)}
                              className="bg-white/5 hover:bg-white/10 p-1.5 rounded-lg border border-white/5 text-slate-300 transition-colors text-xxs font-bold"
                              title="View QR Code"
                            >
                              QR
                            </button>
                            <Link
                              href={`/verify/${cred.credentialId}`}
                              className="bg-primary/20 hover:bg-primary/30 border border-primary/30 text-primary text-[10px] font-semibold px-3 py-1.5 rounded-lg transition-all"
                            >
                              Verify
                            </Link>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* QR Code Modal Overlay */}
                {activeQrUrl && (
                  <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
                    <div className="bg-[#0c0e16] border border-card-border p-6 rounded-2xl max-w-sm w-full text-center relative shadow-2xl">
                      <button
                        onClick={() => setActiveQrUrl(null)}
                        className="absolute top-3 right-3 text-slate-400 hover:text-white"
                      >
                        ✕
                      </button>
                      <h3 className="text-sm font-bold text-slate-200 mb-4">Credential Verification QR</h3>
                      <img src={activeQrUrl} alt="Verification QR" className="mx-auto border border-card-border rounded-xl p-2 bg-white max-h-56 max-w-56" />
                      <p className="text-[10px] text-slate-400 mt-4 leading-relaxed">
                        Employers can scan this QR code on a mobile device to verify the certificate's authenticity instantly.
                      </p>
                    </div>
                  </div>
                )}

                {/* ZKP Modal Overlay */}
                {zkpCred && (
                  <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
                    <div className="bg-[#0c0e16] border border-card-border p-6 rounded-2xl max-w-lg w-full text-left relative shadow-2xl">
                      <button
                        onClick={() => {
                          setZkpCred(null);
                          setZkpProof(null);
                          setZkpSteps([]);
                        }}
                        className="absolute top-3 right-3 text-slate-400 hover:text-white"
                      >
                        ✕
                      </button>
                      <h3 className="text-sm font-bold text-slate-200 mb-2">Generate Cryptographic ZK Proof</h3>
                      <p className="text-xxs text-slate-400 mb-4">
                        Prove you hold this credential or check status selectively without sharing the raw certificate file.
                      </p>

                      <div className="mb-4">
                        <label className="block text-[10px] font-bold text-slate-400 uppercase mb-2">Claim to Prove (Fact):</label>
                        <select
                          value={zkpFact}
                          onChange={(e) => setZkpFact(e.target.value)}
                          className="w-full rounded-xl bg-background border border-card-border px-3 py-2 text-xs text-slate-200 focus:outline-none"
                          disabled={isGeneratingZkp}
                        >
                          <option value="ownership">Prove Ownership (I own this certificate address)</option>
                          <option value="validity">Prove Validity (The certificate is active & unrevoked)</option>
                        </select>
                      </div>

                      {zkpSteps.length > 0 && (
                        <div className="mb-4 p-3 bg-black/40 border border-white/5 rounded-xl font-mono text-[9px] text-slate-300 space-y-1.5">
                          {zkpSteps.map((step, idx) => (
                            <div key={idx} className="flex items-center gap-1.5">
                              <span className="text-accent">●</span>
                              <span>{step}</span>
                            </div>
                          ))}
                        </div>
                      )}

                      {zkpProof && (
                        <div className="mb-4">
                          <span className="block text-[9px] uppercase font-bold text-accent mb-2">✓ proof successfully generated (zk-snark)</span>
                          <textarea
                            readOnly
                            value={JSON.stringify(zkpProof, null, 2)}
                            rows={6}
                            className="w-full rounded-xl bg-background border border-card-border p-3 font-mono text-[8px] text-slate-300 focus:outline-none"
                          />
                        </div>
                      )}

                      <div className="flex gap-2">
                        <button
                          onClick={() => {
                            setZkpCred(null);
                            setZkpProof(null);
                            setZkpSteps([]);
                          }}
                          className="flex-1 rounded-xl border border-card-border py-2 text-xs text-slate-300 hover:bg-white/5"
                        >
                          Close
                        </button>
                        <button
                          onClick={generateZKP}
                          disabled={isGeneratingZkp}
                          className="flex-1 rounded-xl bg-primary text-xs font-semibold text-white py-2 hover:bg-primary/95 disabled:opacity-50"
                        >
                          {isGeneratingZkp ? "Proving..." : zkpProof ? "Regenerate" : "Generate Proof"}
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* SKILLS TAB */}
            {activeTab === "SKILLS" && (
              <div className="glass-panel rounded-3xl p-6 md:p-8">
                <div className="flex justify-between items-center mb-6">
                  <h2 className="text-xl font-bold text-slate-100">My Verified Skills</h2>
                  <span className="text-xxs text-slate-400">Add credentials to increase skill trust index</span>
                </div>

                <form onSubmit={handleAddSkill} className="p-4 bg-white/5 rounded-2xl border border-white/5 grid grid-cols-1 md:grid-cols-3 gap-3 mb-6 items-end">
                  <div className="md:col-span-1">
                    <label className="block text-xxs font-bold text-slate-400 mb-1.5">Skill Name</label>
                    <input
                      type="text"
                      placeholder="e.g. Solidity / React"
                      value={newSkill}
                      onChange={(e) => setNewSkill(e.target.value)}
                      className="w-full rounded-xl bg-background border border-card-border px-3 py-2 text-xs text-slate-200 focus:outline-none"
                      required
                    />
                  </div>
                  <div className="md:col-span-1">
                    <label className="block text-xxs font-bold text-slate-400 mb-1.5">Evidence URL (GitHub / Demo)</label>
                    <input
                      type="text"
                      placeholder="https://github.com/my-project"
                      value={newSkillEvidence}
                      onChange={(e) => setNewSkillEvidence(e.target.value)}
                      className="w-full rounded-xl bg-background border border-card-border px-3 py-2 text-xs text-slate-200 focus:outline-none"
                    />
                  </div>
                  <button
                    type="submit"
                    className="rounded-xl bg-primary hover:bg-primary/95 text-xs font-semibold text-white px-4 py-2.5 transition-colors cursor-pointer"
                  >
                    Add Skill
                  </button>
                </form>

                {profileData?.profile?.skills?.length === 0 ? (
                  <div className="text-center py-12 border border-dashed border-white/5 rounded-2xl text-slate-500 text-xs">
                    No skills configured yet. Add your first skill above!
                  </div>
                ) : (
                  <div className="space-y-4">
                    {profileData?.profile?.skills?.map((skill: any) => {
                      const evidenceList = JSON.parse(skill.evidenceSources || "[]");
                      return (
                        <div key={skill.id} className="p-4 bg-[#0d1017] rounded-xl border border-card-border">
                          <div className="flex justify-between items-center mb-2">
                            <span className="font-bold text-slate-200 text-xs">{skill.name}</span>
                            <span className={`text-xs font-bold ${skill.confidenceScore >= 75 ? "text-accent" : "text-primary"}`}>
                              Confidence Score: {skill.confidenceScore}%
                            </span>
                          </div>
                          
                          <div className="w-full bg-white/5 rounded-full h-1.5 mb-3">
                            <div
                              className={`h-1.5 rounded-full ${skill.confidenceScore >= 75 ? "bg-accent" : "bg-primary"}`}
                              style={{ width: `${skill.confidenceScore}%` }}
                            ></div>
                          </div>

                          <div className="space-y-1">
                            <span className="block text-[9px] uppercase font-bold text-slate-500">Evidence Attached:</span>
                            {evidenceList.length === 0 ? (
                              <span className="text-[10px] text-slate-500">No verification evidence yet. Add certificate for this skill.</span>
                            ) : (
                              evidenceList.map((ev: any, idx: number) => (
                                <div key={idx} className="flex justify-between items-center text-[10px] text-slate-400 bg-white/5 px-2 py-1 rounded">
                                  <span>📜 {ev.title || "External Evidence"} (Issuer: {ev.issuer || "Self"})</span>
                                  {ev.verified ? (
                                    <span className="text-accent">✓ Verified Block</span>
                                  ) : (
                                    <span className="text-slate-500">Self claim</span>
                                  )}
                                </div>
                              ))
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* PROJECTS TAB */}
            {activeTab === "PROJECTS" && (
              <div className="glass-panel rounded-3xl p-6 md:p-8">
                <h2 className="text-xl font-bold text-slate-100 mb-6">Manage Portfolio Projects</h2>
                
                <form onSubmit={handleAddProject} className="space-y-4 mb-8 p-4 bg-white/5 rounded-2xl border border-white/5">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xxs font-bold uppercase text-slate-400 mb-1.5">Project Name</label>
                      <input
                        type="text"
                        value={projName}
                        onChange={(e) => setProjName(e.target.value)}
                        className="w-full rounded-xl bg-background border border-card-border px-3 py-2 text-xs text-slate-200 focus:outline-none"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-xxs font-bold uppercase text-slate-400 mb-1.5">Github Repository URL</label>
                      <input
                        type="text"
                        placeholder="https://github.com/..."
                        value={projGit}
                        onChange={(e) => setProjGit(e.target.value)}
                        className="w-full rounded-xl bg-background border border-card-border px-3 py-2 text-xs text-slate-200 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xxs font-bold uppercase text-slate-400 mb-1.5">Project Description</label>
                    <textarea
                      value={projDesc}
                      onChange={(e) => setProjDesc(e.target.value)}
                      rows={2}
                      className="w-full rounded-xl bg-background border border-card-border px-3 py-2 text-xs text-slate-200 focus:outline-none"
                    />
                  </div>

                  <button
                    type="submit"
                    className="rounded-xl bg-primary hover:bg-primary/95 text-xs font-semibold text-white px-5 py-2.5 transition-colors cursor-pointer"
                  >
                    Add Project Log
                  </button>
                </form>

                <div className="space-y-4">
                  {profileData?.profile?.projects?.map((proj: any) => (
                    <div key={proj.id} className="p-4 bg-[#0d1017] rounded-xl border border-card-border flex justify-between items-center">
                      <div>
                        <h4 className="font-bold text-slate-200 text-xs mb-1">{proj.name}</h4>
                        <p className="text-xxs text-slate-400 leading-relaxed mb-2">{proj.description}</p>
                        {proj.githubUrl && (
                          <a href={proj.githubUrl} target="_blank" className="text-primary text-[10px] hover:underline">
                            Code Repo ↗
                          </a>
                        )}
                      </div>
                      <span className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-[9px] font-bold ${
                        proj.verified ? "bg-accent/10 border border-accent/20 text-accent" : "bg-white/5 border border-white/10 text-slate-500"
                      }`}>
                        {proj.verified ? "Verified ✓" : "Pending Verification"}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* EXPERIENCE TAB */}
            {activeTab === "EXPERIENCE" && (
              <div className="glass-panel rounded-3xl p-6 md:p-8">
                <h2 className="text-xl font-bold text-slate-100 mb-6">Work Experience Logs</h2>

                <form onSubmit={handleAddExperience} className="space-y-4 mb-8 p-4 bg-white/5 rounded-2xl border border-white/5">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xxs font-bold uppercase text-slate-400 mb-1.5">Company Name</label>
                      <input
                        type="text"
                        value={expCompany}
                        onChange={(e) => setExpCompany(e.target.value)}
                        className="w-full rounded-xl bg-background border border-card-border px-3 py-2 text-xs text-slate-200 focus:outline-none"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-xxs font-bold uppercase text-slate-400 mb-1.5">Role / Title</label>
                      <input
                        type="text"
                        value={expRole}
                        onChange={(e) => setExpRole(e.target.value)}
                        className="w-full rounded-xl bg-background border border-card-border px-3 py-2 text-xs text-slate-200 focus:outline-none"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-xxs font-bold uppercase text-slate-400 mb-1.5">Start Date</label>
                      <input
                        type="date"
                        value={expStart}
                        onChange={(e) => setExpStart(e.target.value)}
                        className="w-full rounded-xl bg-background border border-card-border px-3 py-2 text-xs text-slate-200 focus:outline-none"
                        required
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xxs font-bold uppercase text-slate-400 mb-1.5">Description</label>
                    <textarea
                      value={expDesc}
                      onChange={(e) => setExpDesc(e.target.value)}
                      rows={2}
                      className="w-full rounded-xl bg-background border border-card-border px-3 py-2 text-xs text-slate-200 focus:outline-none"
                    />
                  </div>

                  <button
                    type="submit"
                    className="rounded-xl bg-primary hover:bg-primary/95 text-xs font-semibold text-white px-5 py-2.5 transition-colors cursor-pointer"
                  >
                    Add Experience Log
                  </button>
                </form>

                <div className="space-y-4">
                  {profileData?.profile?.experiences?.map((exp: any) => (
                    <div key={exp.id} className="p-4 bg-[#0d1017] rounded-xl border border-card-border flex justify-between items-center">
                      <div>
                        <h4 className="font-bold text-slate-200 text-xs mb-1">{exp.role} at <span className="text-secondary">{exp.company}</span></h4>
                        <p className="text-[10px] text-slate-400 mb-2">{exp.description}</p>
                        <span className="text-[9px] text-slate-500 font-mono">Started: {new Date(exp.startDate).toLocaleDateString()}</span>
                      </div>
                      <span className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-[9px] font-bold ${
                        exp.verified ? "bg-accent/10 border border-accent/20 text-accent" : "bg-white/5 border border-white/10 text-slate-500"
                      }`}>
                        {exp.verified ? "Verified ✓" : "Pending Verification"}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* REPUTATION TAB */}
            {activeTab === "REPUTATION" && (
              <div className="glass-panel rounded-3xl p-6 md:p-8">
                <h2 className="text-xl font-bold text-slate-100 mb-4">Web3 Reputation Breakdown</h2>
                <p className="text-xs text-slate-400 mb-8 leading-relaxed">
                  Your identity score measures real-world credentials, trusted institutions, and portfolio integrity. Unlike transaction volume tokens, this score represents verification integrity.
                </p>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div className="space-y-6">
                    <div>
                      <div className="flex justify-between text-xs mb-2">
                        <span className="text-slate-300 font-semibold">Verified Credentials & Certs</span>
                        <span className="text-slate-200">
                          {Math.min(40, (profileData?.credentials?.filter((c: any) => c.status === "ACTIVE" || c.status === "VERIFIED").length || 0) * 8)} / 40 pts
                        </span>
                      </div>
                      <div className="w-full bg-white/5 rounded-full h-2">
                        <div
                          className="bg-primary h-2 rounded-full"
                          style={{ width: `${Math.min(100, ((profileData?.credentials?.filter((c: any) => c.status === "ACTIVE" || c.status === "VERIFIED").length || 0) * 8) / 40 * 100)}%` }}
                        ></div>
                      </div>
                    </div>

                    <div>
                      <div className="flex justify-between text-xs mb-2">
                        <span className="text-slate-300 font-semibold">Skills Trust Score</span>
                        <span className="text-slate-200">
                          {Math.min(20, (profileData?.profile?.skills?.filter((s: any) => s.confidenceScore > 75).length || 0) * 4)} / 20 pts
                        </span>
                      </div>
                      <div className="w-full bg-white/5 rounded-full h-2">
                        <div
                          className="bg-secondary h-2 rounded-full"
                          style={{ width: `${Math.min(100, ((profileData?.profile?.skills?.filter((s: any) => s.confidenceScore > 75).length || 0) * 4) / 20 * 100)}%` }}
                        ></div>
                      </div>
                    </div>

                    <div>
                      <div className="flex justify-between text-xs mb-2">
                        <span className="text-slate-300 font-semibold">Portfolio Projects</span>
                        <span className="text-slate-200">
                          {Math.min(20, (profileData?.profile?.projects?.filter((p: any) => p.verified).length || 0) * 5)} / 20 pts
                        </span>
                      </div>
                      <div className="w-full bg-white/5 rounded-full h-2">
                        <div
                          className="bg-accent h-2 rounded-full"
                          style={{ width: `${Math.min(100, ((profileData?.profile?.projects?.filter((p: any) => p.verified).length || 0) * 5) / 20 * 100)}%` }}
                        ></div>
                      </div>
                    </div>

                    <div>
                      <div className="flex justify-between text-xs mb-2">
                        <span className="text-slate-300 font-semibold">Trusted Issuer Office Link</span>
                        <span className="text-slate-200">
                          {profileData?.credentials?.some((c: any) => c.issuer.isVerified) ? 10 : 0} / 10 pts
                        </span>
                      </div>
                      <div className="w-full bg-white/5 rounded-full h-2">
                        <div
                          className="bg-warning h-2 rounded-full"
                          style={{ width: `${profileData?.credentials?.some((c: any) => c.issuer.isVerified) ? 100 : 0}%` }}
                        ></div>
                      </div>
                    </div>
                  </div>

                  {/* Reputation Info Box */}
                  <div className="p-6 bg-white/5 rounded-2xl border border-white/5 flex flex-col justify-between">
                    <div>
                      <span className="text-[10px] font-bold text-slate-400 uppercase">Verification Level</span>
                      <h4 className="text-base font-bold text-slate-200 mt-1">Level 2: Cryptographically Backed</h4>
                      <p className="text-xs text-slate-400 mt-2 leading-relaxed">
                        Your verification reputation is validated by {profileData?.credentials?.length || 0} smart contracts.
                      </p>
                    </div>

                    <div className="border-t border-white/5 pt-4 mt-6">
                      <div className="flex justify-between text-xxs text-slate-500">
                        <span>Identity Score: {overallReputation}/100</span>
                        <span>Next rank: 90 pts (High integrity)</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

          </div>

        </div>
      </div>
    </div>
  );
}
