"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useWallet, UserRole } from "@/context/WalletContext";

export default function Navbar() {
  const {
    isConnected,
    walletAddress,
    role,
    name,
    isSimulated,
    connectRealWallet,
    connectSimulatedWallet,
    disconnectWallet,
    switchRole,
  } = useWallet();

  const pathname = usePathname();
  const router = useRouter();
  const [showRoleMenu, setShowRoleMenu] = useState(false);
  const [quickVerifyId, setQuickVerifyId] = useState("");

  const handleQuickVerify = (e: React.FormEvent) => {
    e.preventDefault();
    if (quickVerifyId.trim()) {
      router.push(`/verify/${quickVerifyId.trim()}`);
      setQuickVerifyId("");
    }
  };

  const getDashboardLink = () => {
    if (role === "STUDENT") return "/dashboard";
    if (role === "ISSUER") return "/issuer";
    if (role === "EMPLOYER") return "/employer";
    if (role === "ADMIN") return "/admin";
    return "/dashboard";
  };

  return (
    <nav className="sticky top-0 z-40 w-full border-b border-card-border bg-background/80 backdrop-blur-md">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between gap-4">
          {/* Logo */}
          <div className="flex items-center gap-2">
            <Link href="/" className="flex items-center gap-2 group">
              <span className="h-9 w-9 rounded-lg bg-gradient-to-tr from-primary to-secondary p-[2px] flex items-center justify-center shadow-lg group-hover:scale-105 transition-transform">
                <span className="h-full w-full rounded-[6px] bg-background flex items-center justify-center font-mono font-extrabold text-sm text-transparent bg-clip-text bg-gradient-to-tr from-primary to-secondary">
                  AV
                </span>
              </span>
              <span className="font-sans font-bold text-xl tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-slate-50 via-slate-100 to-indigo-200">
                AuraVerify
              </span>
            </Link>
          </div>

          {/* Quick Search Verification */}
          <form onSubmit={handleQuickVerify} className="hidden md:flex items-center flex-1 max-w-sm relative">
            <input
              type="text"
              placeholder="Quick verify Credential ID (e.g. SKILL-2026-X)..."
              value={quickVerifyId}
              onChange={(e) => setQuickVerifyId(e.target.value)}
              className="w-full text-xs rounded-full bg-[#0e111a] border border-white/5 px-4 py-2 text-slate-300 placeholder:text-slate-500 focus:outline-none focus:border-primary/50 focus:ring-1 focus:ring-primary/20 transition-all"
            />
            <button
              type="submit"
              className="absolute right-2 top-1.5 text-xs text-primary font-medium hover:text-secondary px-2 transition-colors"
            >
              Verify
            </button>
          </form>

          {/* Navigation Links & Wallet Actions */}
          <div className="flex items-center gap-4">
            <Link
              href="/"
              className={`text-sm font-medium transition-colors hover:text-primary ${
                pathname === "/" ? "text-primary" : "text-slate-300"
              }`}
            >
              Home
            </Link>

            {isConnected && (
              <Link
                href={getDashboardLink()}
                className={`text-sm font-medium transition-colors hover:text-primary ${
                  pathname.startsWith("/dashboard") ||
                  pathname.startsWith("/issuer") ||
                  pathname.startsWith("/employer") ||
                  pathname.startsWith("/admin")
                    ? "text-primary"
                    : "text-slate-300"
                }`}
              >
                Dashboard
              </Link>
            )}

            {/* Wallet Info / Connect Button */}
            {isConnected ? (
              <div className="flex items-center gap-2">
                {/* Role switch toggle (Developer Panel) */}
                <div className="relative">
                  <button
                    onClick={() => setShowRoleMenu(!showRoleMenu)}
                    className="flex items-center gap-1.5 rounded-full border border-card-border bg-card/60 px-3 py-1.5 text-xs font-semibold text-primary hover:bg-card hover:border-primary/30 transition-all"
                  >
                    Role: <span className="text-secondary">{role}</span>
                    <svg
                      className={`h-3 w-3 text-slate-400 transition-transform ${showRoleMenu ? "rotate-180" : ""}`}
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                    </svg>
                  </button>

                  {showRoleMenu && (
                    <div className="absolute right-0 mt-2 w-56 rounded-xl border border-card-border bg-[#0d1017] p-2 shadow-2xl ring-1 ring-black/5 animate-in fade-in-50 slide-in-from-top-2 duration-150">
                      <div className="px-3 py-2 text-xxs font-bold tracking-wider text-slate-500 uppercase">
                        Developer Role Panel
                      </div>
                      {(["STUDENT", "ISSUER", "EMPLOYER", "ADMIN"] as UserRole[]).map((r) => (
                        <button
                          key={r}
                          onClick={() => {
                            switchRole(r);
                            setShowRoleMenu(false);
                            // Redirect to respective dashboard page to see changes
                            if (r === "STUDENT") router.push("/dashboard");
                            if (r === "ISSUER") router.push("/issuer");
                            if (r === "EMPLOYER") router.push("/employer");
                            if (r === "ADMIN") router.push("/admin");
                          }}
                          className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs transition-colors ${
                            role === r
                              ? "bg-primary/10 text-primary font-semibold"
                              : "text-slate-300 hover:bg-white/5 hover:text-white"
                          }`}
                        >
                          <span>{r.charAt(0) + r.slice(1).toLowerCase()}</span>
                          {role === r && (
                            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                            </svg>
                          )}
                        </button>
                      ))}
                      <div className="border-t border-white/5 my-2"></div>
                      <button
                        onClick={() => {
                          disconnectWallet();
                          setShowRoleMenu(false);
                          router.push("/");
                        }}
                        className="flex w-full items-center gap-1.5 rounded-lg px-3 py-2 text-left text-xs text-red-400 hover:bg-red-500/10 transition-colors"
                      >
                        Disconnect Wallet
                      </button>
                    </div>
                  )}
                </div>

                {/* Wallet Details */}
                <div className="hidden sm:flex flex-col text-right">
                  <span className="text-xs font-semibold text-slate-100 max-w-[120px] truncate">{name}</span>
                  <span className="text-xxs font-mono text-slate-400">
                    {walletAddress?.substring(0, 6)}...{walletAddress?.substring(walletAddress.length - 4)}
                  </span>
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                {/* Onboard simulated wallet directly */}
                <button
                  onClick={() => connectSimulatedWallet("STUDENT")}
                  className="rounded-full bg-gradient-to-r from-primary/20 to-secondary/20 hover:from-primary/30 hover:to-secondary/30 border border-primary/30 hover:border-primary/50 text-xs font-semibold text-indigo-200 px-4 py-2 transition-all cursor-pointer"
                >
                  Simulate Onboarding
                </button>
                <button
                  onClick={connectRealWallet}
                  className="rounded-full bg-gradient-to-r from-primary to-secondary hover:from-primary/95 hover:to-secondary/95 text-xs font-semibold text-white px-4 py-2 shadow-md shadow-primary/20 hover:shadow-primary/35 active:scale-95 transition-all cursor-pointer"
                >
                  Connect Wallet
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
}
