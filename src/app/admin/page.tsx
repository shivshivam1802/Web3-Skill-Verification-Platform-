"use client";

import React, { useState, useEffect } from "react";
import Navbar from "@/components/Navbar";
import { useWallet } from "@/context/WalletContext";
import { useRouter } from "next/navigation";

export default function AdminDashboard() {
  const { isConnected, walletAddress, role } = useWallet();
  const router = useRouter();

  const [adminData, setAdminData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("ISSUERS");

  const fetchAdminData = async () => {
    try {
      const res = await fetch("/api/admin/metrics");
      const data = await res.json();
      if (res.ok && data.success) {
        setAdminData(data);
      }
    } catch (error) {
      console.error("Failed to load admin stats:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!isConnected) {
      router.push("/");
      return;
    }
    if (role !== "ADMIN") {
      if (role === "STUDENT") router.push("/dashboard");
      if (role === "ISSUER") router.push("/issuer");
      if (role === "EMPLOYER") router.push("/employer");
      return;
    }
    fetchAdminData();
  }, [isConnected, walletAddress, role]);

  const handleApproveIssuer = async (issuerId: string) => {
    try {
      const res = await fetch("/api/admin/metrics", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "APPROVE_ISSUER",
          targetId: issuerId,
        }),
      });
      if (res.ok) {
        alert("Issuer organization approved successfully!");
        fetchAdminData();
      }
    } catch (error) {
      alert("Failed to approve issuer.");
    }
  };

  const handleRejectIssuer = async (issuerId: string) => {
    try {
      const res = await fetch("/api/admin/metrics", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "REJECT_ISSUER",
          targetId: issuerId,
        }),
      });
      if (res.ok) {
        alert("Issuer organization rejected and removed.");
        fetchAdminData();
      }
    } catch (error) {
      alert("Failed to reject issuer.");
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background text-slate-100 flex items-center justify-center">
        <div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full"></div>
      </div>
    );
  }

  const stats = adminData?.stats || {
    users: { total: 0, students: 0, issuers: 0, employers: 0 },
    credentials: { total: 0, active: 0, verified: 0, revoked: 0, suspicious: 0 },
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Navbar />

      <div className="flex-1 mx-auto max-w-7xl w-full px-4 py-8 sm:px-6 lg:px-8">
        
        {/* Overview Stats */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-8">
          {[
            { label: "Total Users", val: stats.users.total, color: "text-slate-200" },
            { label: "Active Certs", val: stats.credentials.active, color: "text-accent" },
            { label: "Verified Certs", val: stats.credentials.verified, color: "text-primary" },
            { label: "Revoked Records", val: stats.credentials.revoked, color: "text-red-400" },
            { label: "Suspicious Flagged", val: stats.credentials.suspicious, color: "text-warning" },
          ].map((stat, i) => (
            <div key={i} className="glass-panel rounded-2xl p-5 shadow-lg relative overflow-hidden">
              <span className="block text-xxs font-bold text-slate-500 uppercase tracking-wider">{stat.label}</span>
              <span className={`text-2xl font-black ${stat.color} block mt-1`}>{stat.val}</span>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          
          {/* Sidebar Tabs */}
          <div className="lg:col-span-1 flex flex-col gap-2">
            {[
              { id: "ISSUERS", label: "Issuer Approvals", icon: "🏢" },
              { id: "FRAUD", label: "Suspicious Logs", icon: "🚨" },
              { id: "TRAFFIC", label: "Verification traffic", icon: "📊" },
              { id: "AUDITS", label: "System Audits", icon: "🔒" },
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

          {/* Main Dashboard Section */}
          <div className="lg:col-span-3">
            
            {/* ISSUER APPROVALS TAB */}
            {activeTab === "ISSUERS" && (
              <div className="glass-panel rounded-3xl p-6 md:p-8">
                <h2 className="text-xl font-bold text-slate-100 mb-6">Pending Organization Approvals</h2>
                
                {adminData?.pendingIssuers?.length === 0 ? (
                  <div className="text-center py-12 text-slate-500 text-xs border border-dashed border-white/5 rounded-2xl">
                    No pending issuer requests. All registered organizations are currently verified.
                  </div>
                ) : (
                  <div className="space-y-4">
                    {adminData?.pendingIssuers?.map((issuer: any) => (
                      <div key={issuer.id} className="p-5 rounded-2xl border border-card-border bg-[#0d1017] flex justify-between items-center shadow-xl">
                        <div>
                          <h4 className="font-bold text-slate-200 text-sm mb-1">{issuer.name}</h4>
                          <span className="text-xxs text-primary font-semibold block mb-2">Type: {issuer.type}</span>
                          <span className="text-xxs text-slate-400 font-mono block">Wallet: {issuer.user.walletAddress}</span>
                          <a href={issuer.website} target="_blank" className="text-xxs text-slate-500 hover:underline">
                            {issuer.website}
                          </a>
                        </div>
                        
                        <div className="flex gap-2">
                          <button
                            onClick={() => handleRejectIssuer(issuer.id)}
                            className="bg-red-500/10 hover:bg-red-500/20 border border-red-500/20 text-red-400 text-xxs font-bold px-3 py-2 rounded-lg"
                          >
                            Reject
                          </button>
                          <button
                            onClick={() => handleApproveIssuer(issuer.id)}
                            className="bg-accent/20 hover:bg-accent/30 border border-accent/30 text-accent text-xxs font-bold px-4 py-2 rounded-lg"
                          >
                            Approve Verify
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* SUSPICIOUS LOGS TAB */}
            {activeTab === "FRAUD" && (
              <div className="glass-panel rounded-3xl p-6 md:p-8">
                <h2 className="text-xl font-bold text-slate-100 mb-6">AI Suspicious Flag Reports</h2>
                
                {adminData?.suspiciousCredentials?.length === 0 ? (
                  <div className="text-center py-12 text-slate-500 text-xs">No suspicious credentials registered. Integrity level high.</div>
                ) : (
                  <div className="space-y-4">
                    {adminData?.suspiciousCredentials?.map((cred: any) => {
                      const fraudDetails = JSON.parse(cred.fraudRiskDetails || "{}");
                      return (
                        <div key={cred.id} className="p-5 rounded-2xl border border-red-500/10 bg-[#0d1017] shadow-xl">
                          <div className="flex justify-between items-center mb-4">
                            <div>
                              <span className="font-bold text-slate-200 text-xs">{cred.skillName}</span>
                              <span className="text-[10px] text-slate-500 font-mono block">ID: {cred.credentialId}</span>
                            </div>
                            <span className="text-xs font-bold text-red-400 bg-red-500/10 border border-red-500/20 px-2 py-0.5 rounded">
                              Risk Score: {cred.fraudRiskScore}%
                            </span>
                          </div>

                          <div className="space-y-1 bg-black/40 border border-white/5 p-3 rounded-xl mb-4">
                            <span className="block text-[8px] uppercase font-bold text-slate-500">Flags Raised:</span>
                            {fraudDetails.reasons?.map((reason: string, idx: number) => (
                              <div key={idx} className="text-xxs text-slate-300 flex items-start gap-1">
                                <span className="text-red-400 mt-0.5 shrink-0">⚠️</span>
                                <span>{reason}</span>
                              </div>
                            ))}
                          </div>

                          <div className="flex justify-between items-center text-xxs border-t border-white/5 pt-3">
                            <span className="text-slate-400">Issued by: {cred.issuer.name}</span>
                            <a
                              href={`/verify/${cred.credentialId}`}
                              className="text-primary hover:underline hover:text-secondary font-semibold"
                            >
                              Inspect Credential ↗
                            </a>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* VERIFICATION TRAFFIC TAB */}
            {activeTab === "TRAFFIC" && (
              <div className="glass-panel rounded-3xl p-6 md:p-8">
                <h2 className="text-xl font-bold text-slate-100 mb-6">Real-Time Verification Query Traffic</h2>
                
                {adminData?.verificationLogs?.length === 0 ? (
                  <div className="text-center py-12 text-slate-500 text-xs">No verification requests logged.</div>
                ) : (
                  <div className="space-y-2 max-h-[500px] overflow-y-auto pr-2 font-mono text-[10px]">
                    {adminData?.verificationLogs?.map((log: any) => (
                      <div key={log.id} className="p-3 bg-[#0d1017] border border-card-border rounded-xl flex justify-between items-center">
                        <div>
                          <span className="text-slate-300 font-semibold">{log.credential.credentialId}</span>
                          <span className="text-slate-500 block">IP: {log.ipAddress} | Browser: {log.userAgent.substring(0, 30)}...</span>
                        </div>
                        <div className="text-right">
                          <span className={`font-bold uppercase ${log.status === "SUCCESS" ? "text-accent" : "text-red-400"}`}>
                            {log.status}
                          </span>
                          <span className="text-slate-500 block text-xxs mt-0.5">{new Date(log.verifiedAt).toLocaleTimeString()}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* SYSTEM AUDITS TAB */}
            {activeTab === "AUDITS" && (
              <div className="glass-panel rounded-3xl p-6 md:p-8">
                <h2 className="text-xl font-bold text-slate-100 mb-6">Global Audit Registry logs</h2>
                
                {adminData?.auditLogs?.length === 0 ? (
                  <div className="text-center py-12 text-slate-500 text-xs">No security events logged.</div>
                ) : (
                  <div className="space-y-2 max-h-[500px] overflow-y-auto pr-2 font-mono text-[10px]">
                    {adminData?.auditLogs?.map((log: any) => (
                      <div key={log.id} className="p-3 bg-[#0d1017] border border-card-border rounded-xl flex justify-between items-center">
                        <div>
                          <span className="text-primary font-bold">{log.action}</span>
                          <p className="text-slate-400 mt-0.5">{log.details}</p>
                          {log.user && (
                            <span className="text-slate-500 text-xxs">Actor: {log.user.walletAddress.substring(0, 10)}... ({log.user.role})</span>
                          )}
                        </div>
                        <span className="text-slate-500 text-xxs">{new Date(log.createdAt).toLocaleString()}</span>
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
