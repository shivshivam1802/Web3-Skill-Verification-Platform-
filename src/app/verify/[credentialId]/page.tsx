"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import { useParams } from "next/navigation";

export default function PublicVerificationPage() {
  const { credentialId } = useParams() as { credentialId: string };

  const [credData, setCredData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [verifyStatus, setVerifyStatus] = useState<any>(null);
  const [isVerifying, setIsVerifying] = useState(false);

  const fetchCredentialAndVerify = async () => {
    if (!credentialId) return;
    try {
      // 1. Fetch certificate details
      const detailRes = await fetch(`/api/credentials/${credentialId}`);
      const detailData = await detailRes.json();
      
      if (!detailRes.ok) {
        throw new Error(detailData.error || "Credential not found in ledger database.");
      }

      setCredData(detailData.credential);

      // 2. Trigger check verify log
      setIsVerifying(true);
      const verifyRes = await fetch(`/api/credentials/${credentialId}/verify`, {
        method: "POST",
      });
      const verifyData = await verifyRes.json();
      setVerifyStatus(verifyData);
    } catch (err: any) {
      setError(err.message || "Failed to load credential information.");
    } finally {
      setIsVerifying(false);
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCredentialAndVerify();
  }, [credentialId]);

  if (loading) {
    return (
      <div className="min-h-screen bg-background text-slate-100 flex items-center justify-center">
        <div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full"></div>
      </div>
    );
  }

  if (error || !credData) {
    return (
      <div className="min-h-screen bg-background flex flex-col">
        <Navbar />
        <div className="flex-1 flex items-center justify-center p-4">
          <div className="glass-panel rounded-3xl p-8 max-w-md w-full text-center">
            <span className="text-3xl">⚠️</span>
            <h2 className="text-lg font-bold text-slate-200 mt-4 mb-2">Registry Query Failed</h2>
            <p className="text-xs text-slate-400 leading-relaxed mb-6">{error || "The requested credential could not be found."}</p>
            <Link href="/" className="rounded-xl bg-primary hover:bg-primary/95 text-xs font-semibold text-white px-6 py-2.5 transition-colors">
              Return Home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const aiDetails = JSON.parse(credData.aiVerifiedDetails || "{}");
  const fraudDetails = JSON.parse(credData.fraudRiskDetails || "{}");
  const isValid = verifyStatus?.success && (credData.status === "ACTIVE" || credData.status === "VERIFIED");

  // Basescan Link Helper
  const explorerUrl = credData.blockchainNetwork.includes("Base")
    ? `https://sepolia.basescan.org/tx/${credData.blockchainTx}`
    : `https://etherscan.io/tx/${credData.blockchainTx}`;

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Navbar />

      <div className="flex-1 mx-auto max-w-4xl w-full px-4 py-12 sm:px-6 lg:px-8">
        
        {/* Verification Status Header */}
        <div className="text-center mb-10">
          {isValid ? (
            <div className="inline-flex flex-col items-center gap-2">
              <span className="h-16 w-16 rounded-full bg-accent/10 border border-accent/35 flex items-center justify-center text-accent text-3xl shadow-xl shadow-accent/5 animate-pulse">
                ✓
              </span>
              <h1 className="text-2xl font-black text-slate-100 mt-3">CREDENTIAL VERIFIED</h1>
              <span className="text-xxs text-accent uppercase font-mono tracking-widest bg-accent/5 border border-accent/20 px-4 py-1 rounded-full">
                Secured on {credData.blockchainNetwork}
              </span>
            </div>
          ) : (
            <div className="inline-flex flex-col items-center gap-2">
              <span className="h-16 w-16 rounded-full bg-red-500/10 border border-red-500/35 flex items-center justify-center text-red-400 text-3xl shadow-xl">
                ✕
              </span>
              <h1 className="text-2xl font-black text-red-400 mt-3">VERIFICATION FAILED</h1>
              <span className="text-xxs text-red-400 uppercase font-mono tracking-widest bg-red-500/5 border border-red-500/20 px-4 py-1 rounded-full">
                {credData.status === "REVOKED" ? "REVOKED CREDENTIAL" : "EXPIRED OR TAMPERED"}
              </span>
            </div>
          )}
        </div>

        {/* Certificate Inspection Details */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          
          {/* Registry Details */}
          <div className="md:col-span-2 glass-panel rounded-3xl p-6 md:p-8 space-y-6">
            <h3 className="text-sm font-bold uppercase tracking-wider text-slate-400">Ledger Registration</h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs leading-relaxed">
              <div>
                <span className="block text-[10px] text-slate-500 uppercase mb-1">Recipient Name</span>
                <span className="font-bold text-slate-200">{aiDetails.extractedName || "Verified Professional"}</span>
              </div>
              <div>
                <span className="block text-[10px] text-slate-500 uppercase mb-1">Recipient Wallet</span>
                <span className="font-mono text-slate-300">{credData.recipientWallet}</span>
              </div>
              <div>
                <span className="block text-[10px] text-slate-500 uppercase mb-1">Skill / Course Title</span>
                <span className="font-bold text-slate-200">{credData.skillName}</span>
              </div>
              <div>
                <span className="block text-[10px] text-slate-500 uppercase mb-1">Issued By</span>
                <span className="font-semibold text-slate-200">{credData.issuer.name}</span>
              </div>
              <div>
                <span className="block text-[10px] text-slate-500 uppercase mb-1">Issue Date</span>
                <span className="text-slate-300">{new Date(credData.issueDate).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })}</span>
              </div>
              {credData.expiryDate && (
                <div>
                  <span className="block text-[10px] text-slate-500 uppercase mb-1">Expiry Date</span>
                  <span className="text-slate-300">{new Date(credData.expiryDate).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })}</span>
                </div>
              )}
            </div>

            <div className="border-t border-white/5 pt-6 space-y-3 font-mono text-[10px]">
              <div className="flex justify-between gap-4">
                <span className="text-slate-500">Credential ID:</span>
                <span className="text-slate-300">{credData.credentialId}</span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-slate-500">Document SHA-256 Hash:</span>
                <span className="text-slate-300 truncate max-w-[280px]" title={credData.documentHash}>{credData.documentHash}</span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-slate-500">IPFS Storage (CID):</span>
                <a
                  href={`/ipfs/${credData.ipfsHash}.json`}
                  target="_blank"
                  className="text-primary hover:underline hover:text-secondary truncate max-w-[280px]"
                >
                  {credData.ipfsHash}
                </a>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-slate-500">Blockchain Transaction:</span>
                {credData.blockchainTx ? (
                  <a
                    href={explorerUrl}
                    target="_blank"
                    className="text-primary hover:underline hover:text-secondary truncate max-w-[280px]"
                  >
                    {credData.blockchainTx}
                  </a>
                ) : (
                  <span className="text-slate-400">Simulated Ledger Sync</span>
                )}
              </div>
            </div>
          </div>

          {/* Side AI Integrity Report */}
          <div className="md:col-span-1 flex flex-col gap-6">
            
            {/* AI Results */}
            <div className="glass-panel rounded-3xl p-6 relative overflow-hidden">
              <h3 className="text-sm font-bold uppercase tracking-wider text-slate-400 mb-4">AI Verification</h3>
              
              <div className="bg-white/5 rounded-xl p-4 border border-white/5 text-center mb-6">
                <span className="text-[10px] text-slate-400 uppercase font-semibold block">AI Authenticity score</span>
                <span className="text-3xl font-black text-primary mt-1 block">{credData.aiVerifiedScore}%</span>
              </div>

              <div className="space-y-3">
                <div>
                  <span className="block text-[9px] text-slate-500 uppercase">Text Formatting Risk</span>
                  <span className={`text-xs font-bold ${aiDetails.tamperingRisk === "High" ? "text-red-400" : "text-accent"}`}>
                    {aiDetails.tamperingRisk === "Low" ? "Low Risk" : `${aiDetails.tamperingRisk} Risk`}
                  </span>
                </div>
                <div>
                  <span className="block text-[9px] text-slate-500 uppercase">Issuer Match Status</span>
                  <span className="text-xs font-bold text-slate-200">
                    {aiDetails.issuerDetected === credData.issuer.name ? "100% Match" : "Mismatch Warning"}
                  </span>
                </div>
              </div>
            </div>

            {/* Document QR code download */}
            <div className="glass-panel rounded-3xl p-6 text-center">
              <h3 className="text-xs font-bold text-slate-300 uppercase tracking-wider mb-3">Verification QR</h3>
              <img
                src={credData.qrCodeUrl}
                alt="Verification QR"
                className="mx-auto bg-white border border-card-border p-1.5 rounded-xl max-h-36 max-w-36 mb-3"
              />
              <span className="block text-[9px] text-slate-500">Scan to run mobile registry verification</span>
            </div>

          </div>

        </div>

        {/* Real-world Authenticity Reminder */}
        <div className="rounded-2xl border border-yellow-500/10 bg-yellow-500/5 p-5 text-xs text-slate-400 leading-relaxed">
          <span className="font-bold text-warning block mb-1">⚠️ Blockchain Authenticity vs. Real-world Authenticity</span>
          A blockchain verification record proves that this certificate hash was generated and signed by the organization's address on the specified date, without subsequent modifications. Real-world authenticity depends on the trust of the Issuer address. Only rely on Issuer wallets verified by AuraVerify Admins.
        </div>
      </div>
    </div>
  );
}
