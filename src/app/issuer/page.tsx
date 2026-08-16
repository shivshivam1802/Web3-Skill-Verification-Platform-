"use client";

import React, { useState, useEffect } from "react";
import Navbar from "@/components/Navbar";
import { useWallet } from "@/context/WalletContext";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function IssuerDashboard() {
  const { isConnected, walletAddress, role, name } = useWallet();
  const router = useRouter();

  const [issuerStats, setIssuerStats] = useState<any>({ total: 0, active: 0, revoked: 0, expired: 0 });
  const [issuedCreds, setIssuedCreds] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("ISSUE");

  // Single Issuance states
  const [recipientWallet, setRecipientWallet] = useState("");
  const [skillName, setSkillName] = useState("Solidity");
  const [expiryDate, setExpiryDate] = useState("");
  const [certFile, setCertFile] = useState<File | null>(null);
  const [isIssuing, setIsIssuing] = useState(false);

  // Revocation states
  const [revokeCredId, setRevokeCredId] = useState("");
  const [revokeReason, setRevokeReason] = useState("");
  const [isRevoking, setIsRevoking] = useState(false);

  // Staff management states
  const [staffWallets, setStaffWallets] = useState<string[]>([]);
  const [newStaffWallet, setNewStaffWallet] = useState("");

  // Bulk CSV file state
  const [csvFile, setCsvFile] = useState<File | null>(null);
  const [bulkStatus, setBulkStatus] = useState<string[]>([]);
  const [isBulking, setIsBulking] = useState(false);

  const fetchIssuerData = async () => {
    if (!walletAddress) return;
    try {
      // 1. Fetch credentials issued by this issuer
      const profileRes = await fetch(`/api/profile/${walletAddress}`);
      const profileData = await profileRes.json();
      
      if (profileRes.ok && profileData.issuer) {
        const issuerId = profileData.issuer.id;
        
        // Fetch issued credentials list
        const credRes = await fetch(`/api/credentials?issuerId=${issuerId}`);
        const credData = await credRes.json();
        
        if (credRes.ok && credData.success) {
          const list = credData.credentials;
          setIssuedCreds(list);

          // Calculate counts
          const total = list.length;
          const active = list.filter((c: any) => c.status === "ACTIVE" || c.status === "VERIFIED").length;
          const revoked = list.filter((c: any) => c.status === "REVOKED").length;
          const expired = list.filter((c: any) => c.status === "EXPIRED").length;
          
          setIssuerStats({ total, active, revoked, expired });

          // Load staff
          const staff = JSON.parse(profileData.issuer.authorizedStaff || "[]");
          setStaffWallets(staff);
        }
      }
    } catch (error) {
      console.error("Failed to load issuer dashboard metrics:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!isConnected) {
      router.push("/");
      return;
    }
    if (role !== "ISSUER") {
      if (role === "STUDENT") router.push("/dashboard");
      if (role === "EMPLOYER") router.push("/employer");
      if (role === "ADMIN") router.push("/admin");
      return;
    }
    fetchIssuerData();
  }, [isConnected, walletAddress, role]);

  const handleIssueCredential = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!recipientWallet || !certFile || !walletAddress) {
      alert("Please fill in recipient wallet and upload certificate document file.");
      return;
    }

    setIsIssuing(true);
    const formData = new FormData();
    formData.append("recipientWallet", recipientWallet.trim());
    formData.append("issuerWallet", walletAddress);
    formData.append("skillName", skillName);
    if (expiryDate) formData.append("expiryDate", expiryDate);
    formData.append("file", certFile);

    try {
      const res = await fetch("/api/credentials", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      
      if (!res.ok) {
        throw new Error(data.error || "Failed to issue credential");
      }

      alert(`Credential ${data.credential.credentialId} issued successfully on ${data.blockchain.network}! AI score: ${data.aiAnalysis.aiScore}%`);
      
      // Reset form
      setRecipientWallet("");
      setExpiryDate("");
      setCertFile(null);
      
      fetchIssuerData();
    } catch (error: any) {
      alert(`Issuance Error: ${error.message}`);
    } finally {
      setIsIssuing(false);
    }
  };

  const handleRevokeCredential = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!revokeCredId.trim() || !revokeReason.trim() || !walletAddress) {
      alert("Please specify Credential ID and reason.");
      return;
    }

    setIsRevoking(true);
    try {
      const res = await fetch(`/api/credentials/${revokeCredId.trim()}/revoke`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          issuerWallet: walletAddress,
          reason: revokeReason,
        }),
      });
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Failed to revoke credential");
      }

      alert(`Credential ${revokeCredId} has been revoked and registered on-chain.`);
      setRevokeCredId("");
      setRevokeReason("");
      fetchIssuerData();
    } catch (error: any) {
      alert(`Revocation Error: ${error.message}`);
    } finally {
      setIsRevoking(false);
    }
  };

  const handleSaveStaff = async () => {
    if (!walletAddress || issuedCreds.length === 0 && !issuedCreds) return;
    try {
      // Find the issuer record first
      const profileRes = await fetch(`/api/profile/${walletAddress}`);
      const profileData = await profileRes.json();
      
      if (profileRes.ok && profileData.issuer) {
        const res = await fetch("/api/issuer", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            issuerId: profileData.issuer.id,
            staffWallets,
          }),
        });
        if (res.ok) {
          alert("Authorized staff wallets list updated successfully!");
          fetchIssuerData();
        }
      }
    } catch (error) {
      alert("Failed to update staff registry.");
    }
  };

  const handleAddStaff = () => {
    if (newStaffWallet.trim() && !staffWallets.includes(newStaffWallet.trim())) {
      setStaffWallets([...staffWallets, newStaffWallet.trim()]);
      setNewStaffWallet("");
    }
  };

  const handleRemoveStaff = (index: number) => {
    const list = [...staffWallets];
    list.splice(index, 1);
    setStaffWallets(list);
  };

  const handleBulkCSV = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!csvFile || !walletAddress) return;

    setIsBulking(true);
    setBulkStatus(["Starting CSV Parsing..."]);

    const reader = new FileReader();
    reader.onload = async (event) => {
      const text = event.target?.result as string;
      const lines = text.split("\n").map(l => l.trim()).filter(l => l.length > 0);
      
      // Parse header: recipientWallet,skillName,expiryDate
      // Skip row 0 (headers)
      const rows = lines.slice(1);
      
      const newLogs: string[] = [];
      newLogs.push(`Found ${rows.length} rows to issue.`);
      setBulkStatus([...newLogs]);

      for (let i = 0; i < rows.length; i++) {
        const columns = rows[i].split(",");
        if (columns.length < 2) {
          newLogs.push(`Row ${i + 1}: Skipped - Insufficient columns.`);
          setBulkStatus([...newLogs]);
          continue;
        }

        const recWallet = columns[0].trim();
        const skill = columns[1].trim();
        const expiry = columns[2]?.trim() || "";

        newLogs.push(`Row ${i + 1}: Attempting to issue ${skill} to ${recWallet.substring(0, 8)}...`);
        setBulkStatus([...newLogs]);

        try {
          // Generate a mock binary mockup for bulk CSV
          const mockFile = new File([new Blob(["bulk-issuance-data"])], `${recWallet}-${skill.toLowerCase()}-certificate.png`, {
            type: "image/png",
          });

          const formData = new FormData();
          formData.append("recipientWallet", recWallet);
          formData.append("issuerWallet", walletAddress);
          formData.append("skillName", skill);
          if (expiry) formData.append("expiryDate", expiry);
          formData.append("file", mockFile);

          const res = await fetch("/api/credentials", {
            method: "POST",
            body: formData,
          });
          const data = await res.json();

          if (res.ok) {
            newLogs.push(`Row ${i + 1}: Success ✓ Credential ${data.credential.credentialId} issued.`);
          } else {
            newLogs.push(`Row ${i + 1}: Failed ✕ - ${data.error}`);
          }
        } catch (error: any) {
          newLogs.push(`Row ${i + 1}: Exception - ${error.message}`);
        }
        setBulkStatus([...newLogs]);
      }
      setIsBulking(false);
      fetchIssuerData();
    };
    reader.readAsText(csvFile);
  };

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
        
        {/* Metric Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          {[
            { label: "Total Issued", val: issuerStats.total, color: "text-primary" },
            { label: "Active", val: issuerStats.active, color: "text-accent" },
            { label: "Revoked", val: issuerStats.revoked, color: "text-red-400" },
            { label: "Expired", val: issuerStats.expired, color: "text-warning" },
          ].map((stat, i) => (
            <div key={i} className="glass-panel rounded-2xl p-5 shadow-lg relative overflow-hidden">
              <span className="block text-xxs font-bold text-slate-500 uppercase tracking-wider">{stat.label}</span>
              <span className={`text-3xl font-black ${stat.color} block mt-1`}>{stat.val}</span>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          
          {/* Sidebar Tabs */}
          <div className="lg:col-span-1 flex flex-col gap-2">
            {[
              { id: "ISSUE", label: "Issue Credential", icon: "➕" },
              { id: "BULK", label: "Bulk CSV Issuance", icon: "📂" },
              { id: "REVOKE", label: "Revoke Credential", icon: "⚠️" },
              { id: "STAFF", label: "Authorized Staff", icon: "👥" },
              { id: "LIST", label: "Issued Registry", icon: "📋" },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-3 rounded-xl px-4 py-3 text-left text-xs font-semibold transition-all ${
                  activeTab === tab.id
                    ? "bg-primary text-white shadow-lg"
                    : "text-slate-400 hover:bg-white/5 hover:text-white"
                }`}
              >
                <span>{tab.icon}</span>
                <span>{tab.label}</span>
              </button>
            ))}
          </div>

          {/* Main Panel Content */}
          <div className="lg:col-span-3">
            
            {/* ISSUE TAB */}
            {activeTab === "ISSUE" && (
              <div className="glass-panel rounded-3xl p-6 md:p-8">
                <h2 className="text-xl font-bold text-slate-100 mb-6">Issue Single Certificate</h2>
                
                <form onSubmit={handleIssueCredential} className="space-y-4">
                  <div>
                    <label className="block text-xxs font-bold uppercase text-slate-400 mb-2">Recipient Wallet Address</label>
                    <input
                      type="text"
                      placeholder="0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266"
                      value={recipientWallet}
                      onChange={(e) => setRecipientWallet(e.target.value)}
                      className="w-full rounded-xl bg-background border border-card-border px-4 py-2.5 text-xs text-slate-200 focus:outline-none"
                      required
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xxs font-bold uppercase text-slate-400 mb-2">Skill / Course Name</label>
                      <select
                        value={skillName}
                        onChange={(e) => setSkillName(e.target.value)}
                        className="w-full rounded-xl bg-background border border-card-border px-4 py-2.5 text-xs text-slate-200 focus:outline-none"
                      >
                        <option value="Solidity">Solidity Smart Contracts</option>
                        <option value="React">React & Next.js Framework</option>
                        <option value="JavaScript">Advanced JavaScript</option>
                        <option value="Python">Python Data Science</option>
                        <option value="UI/UX">UI/UX Interface Design</option>
                        <option value="Digital Marketing">Web3 Growth & Marketing</option>
                        <option value="Cybersecurity">Cybersecurity Fundamentals</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xxs font-bold uppercase text-slate-400 mb-2">Expiry Date (Optional)</label>
                      <input
                        type="date"
                        value={expiryDate}
                        onChange={(e) => setExpiryDate(e.target.value)}
                        className="w-full rounded-xl bg-background border border-card-border px-4 py-2.5 text-xs text-slate-200 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xxs font-bold uppercase text-slate-400 mb-2">Certificate File (PDF / PNG / JPG)</label>
                    <input
                      type="file"
                      accept=".pdf,.png,.jpg,.jpeg"
                      onChange={(e) => setCertFile(e.target.files ? e.target.files[0] : null)}
                      className="w-full rounded-xl bg-background border border-card-border px-4 py-2.5 text-xs text-slate-200 focus:outline-none"
                      required
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={isIssuing}
                    className="rounded-xl bg-primary hover:bg-primary/95 text-xs font-semibold text-white px-6 py-3 transition-colors disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer"
                  >
                    {isIssuing ? "Deploying On-Chain & AI Parsing..." : "Issue Digital Credential"}
                  </button>
                </form>
              </div>
            )}

            {/* BULK CSV TAB */}
            {activeTab === "BULK" && (
              <div className="glass-panel rounded-3xl p-6 md:p-8">
                <h2 className="text-xl font-bold text-slate-100 mb-2">Bulk Issuance Upload</h2>
                <p className="text-xs text-slate-400 mb-6">
                  Issue multiple certificates instantly. CSV structure should contain the following headers on line 1: <br />
                  <code className="bg-white/5 border border-white/10 rounded px-1.5 py-0.5 text-secondary font-mono text-[10px]">recipientWallet,skillName,expiryDate</code>
                </p>

                <form onSubmit={handleBulkCSV} className="space-y-4 mb-6">
                  <div>
                    <label className="block text-xxs font-bold uppercase text-slate-400 mb-2">Select CSV File</label>
                    <input
                      type="file"
                      accept=".csv"
                      onChange={(e) => setCsvFile(e.target.files ? e.target.files[0] : null)}
                      className="w-full rounded-xl bg-background border border-card-border px-4 py-2.5 text-xs text-slate-200 focus:outline-none"
                      required
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={isBulking}
                    className="rounded-xl bg-primary hover:bg-primary/95 text-xs font-semibold text-white px-6 py-2.5 transition-colors disabled:opacity-50 cursor-pointer"
                  >
                    {isBulking ? "Processing Bulk Queue..." : "Bulk Issue Certificates"}
                  </button>
                </form>

                {bulkStatus.length > 0 && (
                  <div className="p-4 bg-black/40 border border-white/5 rounded-xl text-xxs font-mono text-slate-300 max-h-56 overflow-y-auto space-y-1">
                    {bulkStatus.map((log, i) => (
                      <div key={i}>{log}</div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* REVOKE TAB */}
            {activeTab === "REVOKE" && (
              <div className="glass-panel rounded-3xl p-6 md:p-8">
                <h2 className="text-xl font-bold text-slate-100 mb-6">Revoke Verification Record</h2>
                
                <form onSubmit={handleRevokeCredential} className="space-y-4">
                  <div>
                    <label className="block text-xxs font-bold uppercase text-slate-400 mb-2">Credential ID</label>
                    <input
                      type="text"
                      placeholder="e.g. SKILL-2026-8F92A1"
                      value={revokeCredId}
                      onChange={(e) => setRevokeCredId(e.target.value)}
                      className="w-full rounded-xl bg-background border border-card-border px-4 py-2.5 text-xs text-slate-200 focus:outline-none"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-xxs font-bold uppercase text-slate-400 mb-2">Revocation Reason</label>
                    <textarea
                      placeholder="e.g. Mistake in recipient wallet / Failed final exam"
                      value={revokeReason}
                      onChange={(e) => setRevokeReason(e.target.value)}
                      rows={3}
                      className="w-full rounded-xl bg-background border border-card-border px-4 py-2.5 text-xs text-slate-200 focus:outline-none"
                      required
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={isRevoking}
                    className="rounded-xl bg-red-500 hover:bg-red-600 text-xs font-semibold text-white px-6 py-2.5 transition-colors disabled:opacity-50 cursor-pointer"
                  >
                    {isRevoking ? "Broadcasting Revocation..." : "Revoke Verification Record"}
                  </button>
                </form>
              </div>
            )}

            {/* STAFF TAB */}
            {activeTab === "STAFF" && (
              <div className="glass-panel rounded-3xl p-6 md:p-8">
                <h2 className="text-xl font-bold text-slate-100 mb-2">Manage Authorized Staff</h2>
                <p className="text-xs text-slate-400 mb-6">
                  Authorize additional developer or team wallets. Delegated staff can sign and issue certificates on behalf of your organization.
                </p>

                <div className="flex gap-2 mb-6">
                  <input
                    type="text"
                    placeholder="Staff Wallet Address (0x...)"
                    value={newStaffWallet}
                    onChange={(e) => setNewStaffWallet(e.target.value)}
                    className="flex-1 rounded-xl bg-background border border-card-border px-4 py-2 text-xs text-slate-200 focus:outline-none"
                  />
                  <button
                    onClick={handleAddStaff}
                    className="bg-white/5 hover:bg-white/10 border border-white/5 px-4 rounded-xl text-xs font-semibold text-slate-300"
                  >
                    Add
                  </button>
                </div>

                <div className="space-y-2 mb-6">
                  {staffWallets.length === 0 ? (
                    <div className="text-slate-500 text-xs">No additional staff wallets authorized.</div>
                  ) : (
                    staffWallets.map((wallet, i) => (
                      <div key={i} className="flex justify-between items-center bg-white/5 border border-white/5 p-3 rounded-xl text-xs font-mono">
                        <span className="text-slate-300">{wallet}</span>
                        <button
                          onClick={() => handleRemoveStaff(i)}
                          className="text-red-400 hover:text-red-500 text-xxs font-bold uppercase"
                        >
                          Delete
                        </button>
                      </div>
                    ))
                  )}
                </div>

                <button
                  onClick={handleSaveStaff}
                  className="rounded-xl bg-primary hover:bg-primary/95 text-xs font-semibold text-white px-6 py-2.5 transition-colors cursor-pointer"
                >
                  Save Staff Changes
                </button>
              </div>
            )}

            {/* LIST TAB */}
            {activeTab === "LIST" && (
              <div className="glass-panel rounded-3xl p-6 md:p-8">
                <h2 className="text-xl font-bold text-slate-100 mb-6">Issued Credentials Registry</h2>

                {issuedCreds.length === 0 ? (
                  <div className="text-center py-12 text-slate-500 text-xs">No credentials issued by your organization yet.</div>
                ) : (
                  <div className="space-y-4 max-h-[500px] overflow-y-auto pr-2">
                    {issuedCreds.map((cred) => (
                      <div key={cred.id} className="p-4 bg-[#0d1017] border border-card-border rounded-xl flex justify-between items-center text-xs">
                        <div>
                          <div className="flex items-center gap-2 mb-1">
                            <span className="font-bold text-slate-200">{cred.skillName}</span>
                            <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded border ${
                              cred.status === "ACTIVE" || cred.status === "VERIFIED"
                                ? "bg-accent/10 border-accent/20 text-accent"
                                : "bg-red-500/10 border-red-500/20 text-red-400"
                            }`}>
                              {cred.status}
                            </span>
                          </div>
                          <p className="text-[10px] text-slate-400 font-mono">ID: {cred.credentialId} | To: {cred.recipientWallet.substring(0, 10)}...</p>
                        </div>

                        <div className="flex gap-2">
                          <Link
                            href={`/verify/${cred.credentialId}`}
                            className="bg-primary/10 border border-primary/20 text-primary px-3 py-1.5 rounded-lg font-semibold hover:bg-primary/20 text-xxs transition-colors"
                          >
                            Verify
                          </Link>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

          </div>

        </div>
      </div>
    </div>
  );
}
