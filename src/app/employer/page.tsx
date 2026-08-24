"use client";

import React, { useState, useEffect } from "react";
import Navbar from "@/components/Navbar";
import { useWallet } from "@/context/WalletContext";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function EmployerSearchDashboard() {
  const { isConnected, walletAddress, role } = useWallet();
  const router = useRouter();

  const [candidates, setCandidates] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Filter states
  const [searchSkill, setSearchSkill] = useState("");
  const [minReputation, setMinReputation] = useState(0);
  const [onlyRemote, setOnlyRemote] = useState(false);

  // Candidate Details Drawer
  const [selectedCandidate, setSelectedCandidate] = useState<any>(null);
  const [candidateCredentials, setCandidateCredentials] = useState<any[]>([]);
  const [loadingCreds, setLoadingCreds] = useState(false);

  const fetchCandidates = async () => {
    try {
      // In local demo, we query all registered profiles in the DB
      // We retrieve profiles with their skills, projects, and experiences
      const res = await fetch("/api/issuer"); // We can repurpose or make a dedicated profiles list endpoint
      // Wait, let's create a dedicated profiles API or fetch all users
      // Let's call /api/auth/wallet (or mock profiles from DB using a new endpoint or query)
      // Actually, we can fetch all users with roles = STUDENT from a new api /api/profile
      // Let's see: we should make sure we have an endpoint that list students.
      // Let's check: we can create an endpoint `src/app/api/profile/route.ts` which returns all students!
      // This is extremely simple and clean. Let's do that!
      const profileListRes = await fetch("/api/profile");
      const listData = await profileListRes.json();
      if (profileListRes.ok && listData.success) {
        setCandidates(listData.profiles);
      }
    } catch (error) {
      console.error("Failed to load candidates:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!isConnected) {
      router.push("/");
      return;
    }
    if (role !== "EMPLOYER") {
      if (role === "STUDENT") router.push("/dashboard");
      if (role === "ISSUER") router.push("/issuer");
      if (role === "ADMIN") router.push("/admin");
      return;
    }
    fetchCandidates();
  }, [isConnected, walletAddress, role]);

  const handleOpenCandidate = async (candidate: any) => {
    setSelectedCandidate(candidate);
    setLoadingCreds(true);
    try {
      const res = await fetch(`/api/profile/${candidate.user.walletAddress}`);
      const data = await res.json();
      if (res.ok && data.success) {
        setCandidateCredentials(data.credentials);
      }
    } catch (error) {
      console.error("Error loading candidate credentials:", error);
    } finally {
      setLoadingCreds(false);
    }
  };

  // Filter candidates locally for responsive interface
  const filteredCandidates = candidates.filter((c: any) => {
    if (searchSkill.trim()) {
      const hasSkill = c.skills?.some((s: any) => s.name.toLowerCase().includes(searchSkill.toLowerCase().trim()));
      if (!hasSkill) return false;
    }
    if (c.reputationScore < minReputation) return false;
    if (onlyRemote && c.location && !c.location.toLowerCase().includes("remote")) return false;
    return true;
  });

  if (loading) {
    return (
      <div className="min-h-screen bg-background text-slate-100 flex items-center justify-center">
        <div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Navbar />

      <div className="flex-1 mx-auto max-w-7xl w-full px-4 py-8 sm:px-6 lg:px-8">
        <div className="text-left mb-8">
          <h1 className="text-2xl font-bold text-slate-100">Candidate Discovery Engine</h1>
          <p className="text-xs text-slate-400">Search and verify top professionals with on-chain reputation logs.</p>
        </div>

        {/* Filter Bar */}
        <div className="glass-panel rounded-2xl p-5 mb-8 grid grid-cols-1 md:grid-cols-4 gap-4 items-center">
          <div>
            <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1.5">Skill</label>
            <input
              type="text"
              placeholder="e.g. Solidity / React"
              value={searchSkill}
              onChange={(e) => setSearchSkill(e.target.value)}
              className="w-full rounded-xl bg-background border border-card-border px-3 py-2 text-xs text-slate-200 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1.5">Min Reputation Score</label>
            <select
              value={minReputation}
              onChange={(e) => setMinReputation(Number(e.target.value))}
              className="w-full rounded-xl bg-background border border-card-border px-3 py-2 text-xs text-slate-200 focus:outline-none"
            >
              <option value={0}>Any Score</option>
              <option value={60}>60+ (Active)</option>
              <option value={80}>80+ (Trusted)</option>
              <option value={90}>90+ (High integrity)</option>
            </select>
          </div>

          <div className="flex items-center gap-2 pt-5">
            <input
              type="checkbox"
              id="remote-check"
              checked={onlyRemote}
              onChange={(e) => setOnlyRemote(e.target.checked)}
              className="rounded bg-background border-card-border text-primary focus:ring-0"
            />
            <label htmlFor="remote-check" className="text-xs text-slate-300 font-semibold cursor-pointer">
              Only Remote location
            </label>
          </div>

          <div className="text-right pt-4">
            <span className="text-xxs font-mono text-slate-500">Found {filteredCandidates.length} matches</span>
          </div>
        </div>

        {/* Candidates Grid */}
        {filteredCandidates.length === 0 ? (
          <div className="text-center py-20 border border-dashed border-white/5 rounded-2xl text-slate-500 text-xs">
            No candidates match your current search parameters. Clear filters to see all developers.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {filteredCandidates.map((candidate) => (
              <div key={candidate.id} className="glass-panel rounded-2xl p-5 hover:border-primary/30 transition-all flex flex-col justify-between shadow-xl">
                <div>
                  <div className="flex justify-between items-center gap-2 mb-4">
                    <span className="h-10 w-10 rounded-full bg-gradient-to-tr from-primary to-secondary flex items-center justify-center font-bold text-slate-200 text-xs">
                      {candidate.name.substring(0, 2).toUpperCase()}
                    </span>
                    <div className="bg-accent/10 border border-accent/20 px-2 py-0.5 rounded text-[10px] font-bold text-accent">
                      Reputation: {candidate.reputationScore}
                    </div>
                  </div>

                  <h3 className="font-bold text-slate-200 text-sm mb-1">{candidate.name}</h3>
                  <p className="text-xxs text-primary font-semibold mb-3">{candidate.headline || "Web3 Developer"}</p>
                  <p className="text-xxs text-slate-400 line-clamp-2 mb-4">{candidate.bio}</p>

                  {/* Skills List */}
                  <div className="space-y-1.5 mb-6">
                    <span className="block text-[9px] uppercase font-bold text-slate-500">Verified Skills:</span>
                    <div className="flex flex-wrap gap-1">
                      {candidate.skills?.map((s: any) => (
                        <span key={s.id} className="text-[10px] bg-white/5 border border-white/5 px-2 py-0.5 rounded text-slate-300">
                          ✓ {s.name} ({s.confidenceScore}%)
                        </span>
                      ))}
                      {(!candidate.skills || candidate.skills.length === 0) && (
                        <span className="text-xxs text-slate-500">No skills declared.</span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="border-t border-white/5 pt-4 flex gap-2">
                  <button
                    onClick={() => handleOpenCandidate(candidate)}
                    className="flex-1 rounded-lg bg-primary/20 hover:bg-primary/30 border border-primary/35 text-primary font-semibold text-xxs py-2 transition-all cursor-pointer text-center"
                  >
                    Verify Credentials
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Candidate Details Drawer Modal */}
        {selectedCandidate && (
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-end">
            <div className="bg-[#0c0e16] border-l border-card-border h-full max-w-lg w-full p-6 overflow-y-auto flex flex-col justify-between shadow-2xl animate-in slide-in-from-right duration-200">
              <div>
                <div className="flex justify-between items-center mb-6">
                  <h2 className="text-base font-bold text-slate-100">Verification Report</h2>
                  <button
                    onClick={() => setSelectedCandidate(null)}
                    className="text-slate-400 hover:text-white"
                  >
                    ✕
                  </button>
                </div>

                <div className="flex items-center gap-4 mb-6">
                  <div className="h-12 w-12 rounded-full bg-gradient-to-tr from-primary to-secondary flex items-center justify-center font-bold text-white text-sm">
                    {selectedCandidate.name.substring(0, 2).toUpperCase()}
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-200 text-sm">{selectedCandidate.name}</h3>
                    <span className="text-xxs text-slate-400 font-mono">{selectedCandidate.user.walletAddress}</span>
                  </div>
                </div>

                <div className="bg-[#0d1017] rounded-xl border border-card-border p-4 mb-6 grid grid-cols-3 gap-2 text-center">
                  <div>
                    <span className="block text-[9px] text-slate-400 uppercase">Reputation</span>
                    <span className="text-base font-black text-primary">{selectedCandidate.reputationScore}</span>
                  </div>
                  <div>
                    <span className="block text-[9px] text-slate-400 uppercase">Skills</span>
                    <span className="text-base font-black text-slate-200">{selectedCandidate.skills?.length || 0}</span>
                  </div>
                  <div>
                    <span className="block text-[9px] text-slate-400 uppercase">Projects</span>
                    <span className="text-base font-black text-slate-200">{selectedCandidate.projects?.length || 0}</span>
                  </div>
                </div>

                <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider mb-3">On-Chain Credential Ledger</h4>
                
                {loadingCreds ? (
                  <div className="text-center py-6">
                    <div className="animate-spin h-5 w-5 border-2 border-primary border-t-transparent rounded-full mx-auto"></div>
                  </div>
                ) : candidateCredentials.length === 0 ? (
                  <div className="text-slate-500 text-xs py-4">No verified certificates found for this candidate.</div>
                ) : (
                  <div className="space-y-3">
                    {candidateCredentials.map((cred) => (
                      <div key={cred.id} className="p-3 bg-[#0d1017] border border-card-border rounded-xl flex justify-between items-center text-xxs">
                        <div>
                          <div className="flex items-center gap-1.5 mb-1">
                            <span className="font-bold text-slate-200">{cred.skillName}</span>
                            <span className={`text-[8px] font-bold px-1 rounded ${
                              cred.status === "ACTIVE" || cred.status === "VERIFIED"
                                ? "bg-accent/10 border border-accent/20 text-accent"
                                : "bg-red-500/10 border border-red-500/20 text-red-400"
                            }`}>
                              {cred.status}
                            </span>
                          </div>
                          <span className="text-slate-500">By: {cred.issuer.name}</span>
                        </div>

                        <Link
                          href={`/verify/${cred.credentialId}`}
                          className="bg-primary/20 hover:bg-primary/30 border border-primary/30 text-primary text-[10px] font-bold px-2 py-1 rounded transition-colors"
                        >
                          Verify Link
                        </Link>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="border-t border-white/5 pt-4 mt-8 flex gap-2">
                <button
                  onClick={() => setSelectedCandidate(null)}
                  className="flex-1 rounded-lg border border-card-border text-slate-300 text-xxs font-semibold py-2 hover:bg-white/5"
                >
                  Close Report
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
