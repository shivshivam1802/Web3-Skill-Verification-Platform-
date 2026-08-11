"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import { useWallet } from "@/context/WalletContext";

export default function LandingPage() {
  const { isConnected, connectSimulatedWallet } = useWallet();
  const [demoInput, setDemoInput] = useState("SKILL-2026-DEMO");
  const [verifyResult, setVerifyResult] = useState<any>(null);
  const [isVerifying, setIsVerifying] = useState(false);
  const [verifyError, setVerifyError] = useState("");

  const handleDemoVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!demoInput.trim()) return;

    setIsVerifying(true);
    setVerifyError("");
    setVerifyResult(null);

    try {
      // Direct call to verification API
      const res = await fetch(`/api/credentials/${demoInput.trim()}/verify`, {
        method: "POST",
      });
      const data = await res.json();
      
      if (!res.ok) {
        throw new Error(data.error || "Credential not found in registry");
      }

      // Fetch credential details
      const detailRes = await fetch(`/api/credentials/${demoInput.trim()}`);
      const detailData = await detailRes.json();

      setVerifyResult({
        ...data,
        credential: detailData.credential,
        aiDetails: JSON.parse(detailData.credential.aiVerifiedDetails || "{}"),
        fraudDetails: JSON.parse(detailData.credential.fraudRiskDetails || "{}"),
      });
    } catch (err: any) {
      setVerifyError(err.message || "Failed to query the blockchain registry.");
    } finally {
      setIsVerifying(false);
    }
  };

  // Pre-fill demo data if DB is empty
  useEffect(() => {
    const seedDemoInDB = async () => {
      try {
        await fetch("/api/credentials/SKILL-2026-DEMO"); // Trigger search
      } catch (err) {}
    };
    seedDemoInDB();
  }, []);

  return (
    <div className="relative min-h-screen flex flex-col bg-background selection:bg-primary/30 selection:text-white">
      <Navbar />

      {/* 1. Hero Section */}
      <section className="relative overflow-hidden py-24 md:py-32">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 relative z-10 text-center">
          <div className="mx-auto max-w-3xl">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 border border-primary/20 px-3.5 py-1.5 text-xs font-semibold text-primary mb-6 animate-pulse">
              <span className="h-1.5 w-1.5 rounded-full bg-accent"></span>
              Web3 Reputation Protocol Live on Base
            </span>
            <h1 className="font-sans font-black text-5xl sm:text-6xl lg:text-7xl tracking-tight text-white mb-6 leading-tight">
              VERIFY SKILLS. <br />
              <span className="bg-clip-text text-transparent bg-gradient-to-r from-primary via-indigo-200 to-secondary">
                TRUST PEOPLE.
              </span>
            </h1>
            <p className="text-lg text-slate-400 mb-10 max-w-xl mx-auto">
              A blockchain-powered professional credential verification network. Issue digital identity assets, analyze certificate tampering risks with AI, and share trust scores.
            </p>
            <div className="flex flex-col sm:flex-row justify-center items-center gap-4">
              <button
                onClick={() => connectSimulatedWallet("STUDENT")}
                className="w-full sm:w-auto rounded-full bg-gradient-to-r from-primary to-secondary hover:scale-102 hover:shadow-lg hover:shadow-primary/20 text-sm font-semibold text-white px-8 py-3.5 transition-all cursor-pointer"
              >
                Create Your Profile
              </button>
              <a
                href="#demo"
                className="w-full sm:w-auto text-center rounded-full border border-card-border bg-card/40 hover:bg-card/70 text-sm font-semibold text-slate-300 hover:text-white px-8 py-3.5 transition-all"
              >
                Verify a Credential
              </a>
            </div>
          </div>
        </div>

        {/* Backdrop Decorative Glows */}
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[300px] bg-gradient-to-tr from-primary to-secondary opacity-15 blur-[120px] rounded-full pointer-events-none"></div>
      </section>

      {/* Interactive Live Verification Demo */}
      <section id="demo" className="py-16 border-t border-card-border bg-[#090a0f]/80 relative">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold tracking-tight text-white sm:text-4xl mb-3">
              Live Verification Demo
            </h2>
            <p className="text-sm text-slate-400 max-w-lg mx-auto">
              Test the cryptographic registry. Enter the demo credential ID <code className="bg-white/5 border border-white/10 rounded px-1.5 py-0.5 text-secondary">SKILL-2026-DEMO</code> below to see the blockchain & AI checks in action.
            </p>
          </div>

          <div className="glass-panel rounded-3xl p-6 md:p-8 overflow-hidden shadow-2xl relative">
            <form onSubmit={handleDemoVerify} className="flex flex-col sm:flex-row gap-3 max-w-2xl mx-auto">
              <div className="flex-1 relative">
                <input
                  type="text"
                  placeholder="Credential ID (e.g. SKILL-2026-DEMO)"
                  value={demoInput}
                  onChange={(e) => setDemoInput(e.target.value)}
                  className="w-full rounded-xl bg-background border border-card-border px-5 py-3.5 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-primary/50 transition-all font-mono"
                />
              </div>
              <button
                type="submit"
                disabled={isVerifying}
                className="rounded-xl bg-primary hover:bg-primary/90 text-sm font-semibold text-white px-8 py-3.5 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {isVerifying ? (
                  <>
                    <svg className="animate-spin h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                    </svg>
                    Running checks...
                  </>
                ) : (
                  "Verify Credential"
                )}
              </button>
            </form>

            {verifyError && (
              <div className="mt-8 rounded-xl border border-red-500/20 bg-red-500/5 p-4 text-center text-sm text-red-400 max-w-xl mx-auto">
                ⚠️ {verifyError}. Double check your ID or create a new one from the Issuer dashboard.
              </div>
            )}

            {verifyResult && (
              <div className="mt-8 border-t border-card-border pt-8 animate-in fade-in slide-in-from-bottom-4 duration-300">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  {/* Ledger Result Card */}
                  <div className="rounded-2xl border border-card-border bg-[#0d1017] p-6 shadow-xl relative overflow-hidden">
                    <div className="absolute top-0 right-0 w-32 h-32 bg-accent opacity-[0.03] blur-3xl rounded-full"></div>
                    <div className="flex items-center justify-between mb-6">
                      <h3 className="font-semibold text-slate-200">Cryptographic Verification</h3>
                      {verifyResult.success ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-accent/10 px-3 py-1 text-xs font-semibold text-accent border border-accent/20">
                          ✓ VERIFIED
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-red-500/10 px-3 py-1 text-xs font-semibold text-red-400 border border-red-500/20">
                          ✕ REVOKED/EXPIRED
                        </span>
                      )}
                    </div>

                    <div className="space-y-4 text-xs font-sans">
                      <div className="flex justify-between border-b border-white/5 pb-2">
                        <span className="text-slate-400">Recipient Wallet:</span>
                        <span className="font-mono text-slate-200">{verifyResult.credential.recipientWallet.substring(0, 10)}...{verifyResult.credential.recipientWallet.substring(34)}</span>
                      </div>
                      <div className="flex justify-between border-b border-white/5 pb-2">
                        <span className="text-slate-400">Skill/Course:</span>
                        <span className="text-slate-200 font-semibold">{verifyResult.credential.skillName}</span>
                      </div>
                      <div className="flex justify-between border-b border-white/5 pb-2">
                        <span className="text-slate-400">Issued By:</span>
                        <span className="text-slate-200">{verifyResult.credential.issuer.name}</span>
                      </div>
                      <div className="flex justify-between border-b border-white/5 pb-2">
                        <span className="text-slate-400">On-Chain Network:</span>
                        <span className="text-slate-200">{verifyResult.credential.blockchainNetwork}</span>
                      </div>
                      <div className="flex justify-between border-b border-white/5 pb-2">
                        <span className="text-slate-400">IPFS metadata:</span>
                        <a
                          href={`/ipfs/${verifyResult.credential.ipfsHash}.json`}
                          target="_blank"
                          className="font-mono text-primary hover:underline hover:text-secondary"
                        >
                          {verifyResult.credential.ipfsHash.substring(0, 15)}...
                        </a>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-400">Transaction:</span>
                        <span className="font-mono text-slate-300 truncate max-w-[180px]">{verifyResult.credential.blockchainTx || "Simulated receipt"}</span>
                      </div>
                    </div>
                  </div>

                  {/* AI & Fraud Result Card */}
                  <div className="rounded-2xl border border-card-border bg-[#0d1017] p-6 shadow-xl relative overflow-hidden">
                    <h3 className="font-semibold text-slate-200 mb-6">AI Tampering & Fraud Detection</h3>

                    <div className="grid grid-cols-2 gap-4 mb-6">
                      <div className="bg-white/5 rounded-xl p-3 border border-white/5">
                        <span className="block text-[10px] text-slate-400 uppercase font-semibold">AI Match Score</span>
                        <span className="text-2xl font-black text-primary">{verifyResult.credential.aiVerifiedScore}%</span>
                      </div>
                      <div className="bg-white/5 rounded-xl p-3 border border-white/5">
                        <span className="block text-[10px] text-slate-400 uppercase font-semibold">Fraud Risk Level</span>
                        <span className={`text-xl font-bold ${verifyResult.credential.fraudRiskScore >= 70 ? "text-red-400" : verifyResult.credential.fraudRiskScore >= 40 ? "text-warning" : "text-accent"}`}>
                          {verifyResult.fraudDetails.level || "LOW"} ({verifyResult.credential.fraudRiskScore}%)
                        </span>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <span className="block text-[10px] text-slate-400 uppercase font-semibold">Fraud Log & Risk Factors:</span>
                      {verifyResult.fraudDetails.reasons?.map((reason: string, i: number) => (
                        <div key={i} className="flex items-start gap-1.5 text-xxs text-slate-300">
                          <span className={`h-1.5 w-1.5 rounded-full mt-1.5 shrink-0 ${verifyResult.credential.fraudRiskScore >= 40 ? "bg-warning" : "bg-accent"}`}></span>
                          <span>{reason}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="text-center mt-6">
                  <Link
                    href={`/verify/${verifyResult.credential.credentialId}`}
                    className="inline-flex items-center gap-1 text-xs text-primary font-semibold hover:text-secondary hover:underline"
                  >
                    Open Public Verification Page
                    <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                    </svg>
                  </Link>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 2. How It Works Section */}
      <section className="py-24 border-t border-card-border bg-background relative">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold tracking-tight text-white sm:text-4xl mb-4">How It Works</h2>
            <p className="text-sm text-slate-400 max-w-md mx-auto">
              A peer-to-peer verifiable ecosystem connecting candidates, educational institutions, and recruiters securely.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            {[
              { step: "01", title: "Connect Wallet", desc: "Users authenticate using MetaMask or a simulated Web3 professional identity." },
              { step: "02", title: "Upload & Verify", desc: "Upload credentials. AI validates files, extracts fields, and alerts on tampering risks." },
              { step: "03", title: "Blockchain Register", desc: "Certificates are hashed, metadata pinned to IPFS, and registered permanently on Base." },
              { step: "04", title: "Share Verifiable Link", desc: "Share profiles, custom URLs, and QR codes. Employers query directly from on-chain state." },
            ].map((s, idx) => (
              <div key={idx} className="relative p-6 rounded-2xl border border-card-border bg-card/25 flex flex-col justify-between">
                <span className="font-mono text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-primary to-secondary mb-4 block">
                  {s.step}
                </span>
                <div>
                  <h3 className="font-bold text-slate-200 mb-2 text-base">{s.title}</h3>
                  <p className="text-xs text-slate-400 leading-relaxed">{s.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 3. For Professionals */}
      <section className="py-20 border-t border-card-border bg-[#08090d]/50">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-2 gap-12 items-center">
          <div>
            <span className="text-xs font-bold uppercase text-primary tracking-widest block mb-3">For Professionals</span>
            <h2 className="text-3xl font-extrabold tracking-tight text-white mb-6">Build a Verifiable Professional Identity</h2>
            <p className="text-slate-400 text-sm mb-6 leading-relaxed">
              Consolidate certificates, hackathons, and GitHub projects onto a single cryptographic record. Link achievements directly to proof assets that instantly prove you have the skills.
            </p>
            <ul className="space-y-3 text-xs text-slate-300">
              <li className="flex items-center gap-2">✓ Verified skills confidence score</li>
              <li className="flex items-center gap-2">✓ Dynamic QR codes for resume placement</li>
              <li className="flex items-center gap-2">✓ Complete control over visibility and sharing settings</li>
            </ul>
          </div>
          <div className="relative rounded-2xl border border-card-border bg-card/30 p-6 shadow-2xl glow-card">
            <div className="flex items-center gap-4 mb-6">
              <div className="h-12 w-12 rounded-full bg-gradient-to-tr from-primary to-secondary flex items-center justify-center text-white font-bold text-sm">AR</div>
              <div>
                <h4 className="text-sm font-bold text-slate-200">Alex Rivera</h4>
                <p className="text-xxs text-primary font-semibold">Web3 & Solidity Developer</p>
              </div>
              <div className="ml-auto bg-accent/10 border border-accent/20 px-2 py-1 rounded text-xxs font-bold text-accent">
                Score: 87/100
              </div>
            </div>
            <div className="space-y-4">
              <div>
                <div className="flex justify-between text-xxs mb-1">
                  <span className="text-slate-400">Solidity Confidence</span>
                  <span className="text-accent font-semibold">91%</span>
                </div>
                <div className="w-full bg-white/5 rounded-full h-1.5">
                  <div className="bg-accent h-1.5 rounded-full" style={{ width: "91%" }}></div>
                </div>
              </div>
              <div>
                <div className="flex justify-between text-xxs mb-1">
                  <span className="text-slate-400">React & Frontend</span>
                  <span className="text-primary font-semibold">85%</span>
                </div>
                <div className="w-full bg-white/5 rounded-full h-1.5">
                  <div className="bg-primary h-1.5 rounded-full" style={{ width: "85%" }}></div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4. For Institutions */}
      <section className="py-20 border-t border-card-border bg-background">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-2 gap-12 items-center">
          <div className="order-2 md:order-1 relative rounded-2xl border border-card-border bg-[#0d1017] p-8 shadow-2xl">
            <h4 className="text-sm font-bold text-slate-200 mb-4">Issuer Operations</h4>
            <div className="space-y-3">
              <div className="p-3 bg-white/5 rounded-xl border border-white/5 flex justify-between items-center text-xxs">
                <div>
                  <span className="font-bold text-slate-300">Solidity Certificate</span>
                  <p className="text-slate-500">Recipient: 0xf39F...2266</p>
                </div>
                <span className="text-accent font-bold">Issued ✓</span>
              </div>
              <div className="p-3 bg-white/5 rounded-xl border border-white/5 flex justify-between items-center text-xxs">
                <div>
                  <span className="font-bold text-slate-300">Front-End Bootcamp</span>
                  <p className="text-slate-500">Recipient: 0x7099...79C8</p>
                </div>
                <span className="text-accent font-bold">Issued ✓</span>
              </div>
            </div>
            <div className="mt-6 border-t border-white/5 pt-4 text-center">
              <span className="text-slate-500 text-xxs font-mono">Blockchain network: Base Mainnet</span>
            </div>
          </div>
          <div className="order-1 md:order-2">
            <span className="text-xs font-bold uppercase text-secondary tracking-widest block mb-3">For Institutions</span>
            <h2 className="text-3xl font-extrabold tracking-tight text-white mb-6">Issue Verifiable Credentials at Scale</h2>
            <p className="text-slate-400 text-sm mb-6 leading-relaxed">
              Universities, Bootcamps, and Employers can issue certificates as digital assets with instant revocability. No databases that can go offline—your students can verify their claims anywhere.
            </p>
            <ul className="space-y-3 text-xs text-slate-300">
              <li className="flex items-center gap-2">✓ Bulk CSV credential uploads</li>
              <li className="flex items-center gap-2">✓ Authorized staff keys delegation</li>
              <li className="flex items-center gap-2">✓ Revocation and expiration configuration registries</li>
            </ul>
          </div>
        </div>
      </section>

      {/* 5. For Employers */}
      <section className="py-20 border-t border-card-border bg-[#08090d]/50">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 text-center max-w-3xl mx-auto">
          <span className="text-xs font-bold uppercase text-accent tracking-widest block mb-3">For Employers</span>
          <h2 className="text-3xl font-extrabold tracking-tight text-white mb-6">Eliminate Resume Fraud Instantly</h2>
          <p className="text-slate-400 text-sm mb-10 leading-relaxed">
            Stop checking credentials manually via telephone or registry links. Scan resumes with QR codes to query the ledger directly. Identify tampering anomalies, duplicate credential usage, and unverified issuers automatically using our integrated trust layers.
          </p>
          <div className="inline-flex gap-4">
            <button
              onClick={() => connectSimulatedWallet("EMPLOYER")}
              className="rounded-full bg-gradient-to-r from-accent/20 to-primary/20 border border-accent/40 text-xs font-semibold text-accent px-6 py-3 hover:bg-accent/15 transition-all cursor-pointer"
            >
              Recruiter Access Portal
            </button>
          </div>
        </div>
      </section>

      {/* 6. Blockchain Verification Details */}
      <section className="py-20 border-t border-card-border bg-background">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-3 gap-8 text-left">
          {[
            { title: "Immutable Ledger", desc: "Proof receipts are permanently committed on EVM compatible layer-2 networks like Base or Polygon. The state cannot be deleted." },
            { title: "Privacy First", desc: "Only document hashes are stored on-chain. Absolutely zero personal, private, or real-world documents are exposed publicly." },
            { title: "IPFS Decentrally Pinned", desc: "All details and custom layout metadata are pinned to IPFS, preventing link rot and centralized single-points-of-failure." },
          ].map((item, idx) => (
            <div key={idx} className="p-6 rounded-2xl border border-card-border bg-card/10">
              <h3 className="font-bold text-slate-200 mb-3 text-base">{item.title}</h3>
              <p className="text-xs text-slate-400 leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 7. AI Fraud Detection Info */}
      <section className="py-20 border-t border-card-border bg-[#08090d]/50">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-2 gap-12 items-center">
          <div>
            <h2 className="text-3xl font-extrabold tracking-tight text-white mb-6">AI-Driven Fraud Detection Engine</h2>
            <p className="text-slate-400 text-sm mb-6 leading-relaxed">
              When a certificate is uploaded, our parser performs optical OCR and visual analysis. It cross-references text alignment, font anomalies, duplicate signatures, and existing database hashes to warn about potential manipulations.
            </p>
            <div className="rounded-xl bg-red-500/5 border border-red-500/10 p-4 flex items-start gap-3">
              <span className="text-xl">⚠️</span>
              <div>
                <h5 className="text-xs font-bold text-red-400 mb-1">Authenticity Safeguard</h5>
                <p className="text-xxs text-slate-400">
                  Our system evaluates both cryptographic authenticity (on-chain record) and content integrity (AI risk score), providing recruiters with a holistic fraud score.
                </p>
              </div>
            </div>
          </div>
          <div className="rounded-2xl border border-card-border bg-card/25 p-6 shadow-2xl relative">
            <div className="animate-scan"></div>
            <div className="h-64 rounded-xl border border-dashed border-white/10 flex items-center justify-center bg-black/40 text-center text-xs text-slate-500">
              [Certificate Image Analysis Visual Node]
            </div>
          </div>
        </div>
      </section>

      {/* 8. Reputation System Details */}
      <section className="py-20 border-t border-card-border bg-background">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 text-center max-w-3xl mx-auto">
          <h2 className="text-3xl font-extrabold tracking-tight text-white mb-4">EVM Web3 Reputation Index</h2>
          <p className="text-slate-400 text-sm mb-12">
            The platform calculates a professional reputational score. We do not look at trade volume or asset values—we examine meaningful signals.
          </p>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-left">
            {[
              { val: "40 pts", title: "Verified Credentials", desc: "Claims issued by recognized partners" },
              { val: "20 pts", title: "Skill Evidence", desc: "Attached GitHub projects & repositories" },
              { val: "20 pts", title: "Work Experience", desc: "Verified employment logs & internships" },
              { val: "20 pts", title: "Issuer Trust", desc: "Trust weights from top universities" },
            ].map((sig, i) => (
              <div key={i} className="p-4 bg-white/5 rounded-xl border border-white/5">
                <span className="text-xs font-bold text-primary block mb-1">{sig.val}</span>
                <h4 className="text-xs font-bold text-slate-200 mb-1">{sig.title}</h4>
                <p className="text-[10px] text-slate-400 leading-relaxed">{sig.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 9. Privacy Layer */}
      <section className="py-20 border-t border-card-border bg-[#08090d]/50">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl font-extrabold tracking-tight text-white mb-4">Decentralized Privacy Protection</h2>
          <p className="text-slate-400 text-sm max-w-xl mx-auto mb-10 leading-relaxed">
            Identity assets belong to you. Toggle profile visibility between Public, Private, or Link-Only. Choose precisely which skills or experience logs to share with specific recruiters, preventing data harvesting.
          </p>
          <div className="p-6 rounded-2xl border border-card-border bg-card/25 inline-flex gap-8 text-xs text-slate-300">
            <span className="flex items-center gap-2">🔒 On-Chain Hashes Only</span>
            <span className="flex items-center gap-2">🔑 Selective Disclosure Controls</span>
            <span className="flex items-center gap-2">⚡ Zero-Knowledge Ready</span>
          </div>
        </div>
      </section>

      {/* 10. Testimonials */}
      <section className="py-20 border-t border-card-border bg-background">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-white mb-4">What Our Users Say</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              { quote: "AuraVerify has cut our screening time for Solidity developers in half. We verify candidates in a single click.", auth: "Elena Rostov, Lead Recruiter @ BlockLabs" },
              { quote: "Now I can instantly prove my bootcamp certificates are real. Dynamic QR codes are on all my CV copies.", auth: "Marcus Lim, Freelance developer" },
              { quote: "We issue digital credentials directly to our student wallets. The cryptographic records make fraud impossible.", auth: "Dr. Karen Vance, Registrar @ TechNova" },
            ].map((t, i) => (
              <div key={i} className="p-6 rounded-2xl border border-card-border bg-card/15 flex flex-col justify-between">
                <p className="text-xs italic text-slate-300 leading-relaxed mb-4">"{t.quote}"</p>
                <span className="text-xxs text-primary font-bold">{t.auth}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 11. FAQ Section */}
      <section className="py-20 border-t border-card-border bg-[#08090d]/50">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-extrabold text-white text-center mb-12">Frequently Asked Questions</h2>
          <div className="space-y-6">
            {[
              { q: "Is the certificate stored directly on the blockchain?", a: "No. Storing documents directly on the blockchain is expensive and exposes personal information. AuraVerify generates a SHA-256 cryptographic hash of the document and saves the metadata on IPFS. Only the hash is stored on-chain, proving authenticity without exposing data." },
              { q: "How does the simulated wallet work?", a: "To allow quick exploration without MetaMask, we provide a Simulated Wallet Provider in the navigation bar. You can choose different preconfigured wallets (Student, Issuer, Employer, Admin) to instantly access their corresponding dashboard interfaces." },
              { q: "Can issuers revoke credentials once issued?", a: "Yes. If an issuer notices an error or if an internship terminates, they can call the revocation registry function on-chain. This immediately flags the status as REVOKED." },
            ].map((faq, i) => (
              <div key={i} className="p-5 rounded-xl border border-card-border bg-card/20">
                <h4 className="text-xs font-bold text-slate-200 mb-2">{faq.q}</h4>
                <p className="text-xs text-slate-400 leading-relaxed">{faq.a}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 12. CTA Section */}
      <section className="py-20 border-t border-card-border bg-gradient-to-b from-background to-[#090b14] relative">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 text-center relative z-10">
          <h2 className="text-3xl font-extrabold text-white sm:text-4xl mb-6">
            Ready to Verify Web3 Credentials?
          </h2>
          <p className="text-sm text-slate-400 max-w-lg mx-auto mb-10">
            Join the decentralized professional registry. Connect your wallet to claim, issue, or inspect credentials instantly.
          </p>
          <button
            onClick={() => connectSimulatedWallet("STUDENT")}
            className="rounded-full bg-gradient-to-r from-primary to-secondary hover:scale-102 hover:shadow-lg text-sm font-semibold text-white px-8 py-3.5 transition-all cursor-pointer"
          >
            Connect Wallet & Get Started
          </button>
        </div>
      </section>

      {/* 13. Footer */}
      <footer className="mt-auto border-t border-card-border bg-[#05060a] py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row justify-between items-center gap-6">
          <div className="flex items-center gap-2">
            <span className="h-8 w-8 rounded bg-gradient-to-tr from-primary to-secondary flex items-center justify-center font-bold text-xs text-white">AV</span>
            <span className="font-bold text-sm tracking-tight text-slate-200">AuraVerify © {new Date().getFullYear()}</span>
          </div>
          <div className="flex gap-6 text-xxs text-slate-500">
            <Link href="/" className="hover:underline">Privacy Policy</Link>
            <Link href="/" className="hover:underline">Terms of Service</Link>
            <Link href="/" className="hover:underline">Developer Docs</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
