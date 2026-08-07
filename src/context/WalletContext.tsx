"use client";

import React, { createContext, useContext, useState, useEffect } from "react";

export type UserRole = "STUDENT" | "ISSUER" | "EMPLOYER" | "ADMIN";

export interface WalletUser {
  address: string;
  role: UserRole;
  name: string;
  isSimulated: boolean;
}

interface WalletContextType {
  isConnected: boolean;
  walletAddress: string | null;
  role: UserRole;
  name: string;
  isSimulated: boolean;
  connectRealWallet: () => Promise<void>;
  connectSimulatedWallet: (role: UserRole, customName?: string) => void;
  disconnectWallet: () => void;
  switchRole: (role: UserRole) => void;
  updateProfileName: (name: string) => void;
}

const WalletContext = createContext<WalletContextType | undefined>(undefined);

const ROLE_NAMES = {
  STUDENT: "Alex Rivera (Student)",
  ISSUER: "TechNova University (Issuer Office)",
  EMPLOYER: "Global Web3 Ventures (HR)",
  ADMIN: "Platform Super Admin",
};

const ROLE_WALLETS = {
  STUDENT: "0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266", // Standard Hardhat Account 0
  ISSUER: "0x70997970C51812dc3A010C7d01b50e0d17dc79C8",  // Hardhat Account 1
  EMPLOYER: "0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC",// Hardhat Account 2
  ADMIN: "0x90F79bf6EB2c4f870365E785982E1f101E93b906",   // Hardhat Account 3
};

export const WalletProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isConnected, setIsConnected] = useState(false);
  const [walletAddress, setWalletAddress] = useState<string | null>(null);
  const [role, setRole] = useState<UserRole>("STUDENT");
  const [name, setName] = useState("");
  const [isSimulated, setIsSimulated] = useState(true);

  // Sync with localStorage on load
  useEffect(() => {
    const savedAddress = localStorage.getItem("wsv_address");
    const savedRole = localStorage.getItem("wsv_role") as UserRole;
    const savedName = localStorage.getItem("wsv_name");
    const savedSimulated = localStorage.getItem("wsv_simulated") !== "false";

    if (savedAddress && savedRole) {
      setWalletAddress(savedAddress);
      setRole(savedRole);
      setName(savedName || ROLE_NAMES[savedRole]);
      setIsSimulated(savedSimulated);
      setIsConnected(true);
    }
  }, []);

  const connectRealWallet = async () => {
    if (typeof window === "undefined" || !window.ethereum) {
      alert("MetaMask or compatible Web3 wallet not found. Please install MetaMask or use Simulated Wallet.");
      return;
    }

    try {
      const accounts = await window.ethereum.request({ method: "eth_requestAccounts" });
      const address = accounts[0];
      
      setWalletAddress(address);
      setIsSimulated(false);
      
      // Default roles for testing with standard MetaMask accounts if desired
      const detectedRole = "STUDENT"; 
      setRole(detectedRole);
      const initialName = "MetaMask User";
      setName(initialName);
      setIsConnected(true);

      localStorage.setItem("wsv_address", address);
      localStorage.setItem("wsv_role", detectedRole);
      localStorage.setItem("wsv_name", initialName);
      localStorage.setItem("wsv_simulated", "false");

      // Register or fetch user profile on backend
      await syncUserWithBackend(address, detectedRole, initialName);
    } catch (error) {
      console.error("User rejected wallet connection:", error);
    }
  };

  const connectSimulatedWallet = (selectedRole: UserRole, customName?: string) => {
    const address = ROLE_WALLETS[selectedRole];
    const defaultName = customName || ROLE_NAMES[selectedRole];

    setWalletAddress(address);
    setRole(selectedRole);
    setName(defaultName);
    setIsSimulated(true);
    setIsConnected(true);

    localStorage.setItem("wsv_address", address);
    localStorage.setItem("wsv_role", selectedRole);
    localStorage.setItem("wsv_name", defaultName);
    localStorage.setItem("wsv_simulated", "true");

    // Sync mock user with backend
    syncUserWithBackend(address, selectedRole, defaultName);
  };

  const disconnectWallet = () => {
    setIsConnected(false);
    setWalletAddress(null);
    setName("");
    
    localStorage.removeItem("wsv_address");
    localStorage.removeItem("wsv_role");
    localStorage.removeItem("wsv_name");
    localStorage.removeItem("wsv_simulated");
  };

  const switchRole = (newRole: UserRole) => {
    if (!isConnected) return;
    
    if (isSimulated) {
      connectSimulatedWallet(newRole);
    } else {
      // Real wallet keeps the address but changes the profile role representation in metadata
      setRole(newRole);
      const newName = newRole === "STUDENT" ? "MetaMask Student" : `MetaMask ${newRole}`;
      setName(newName);
      localStorage.setItem("wsv_role", newRole);
      localStorage.setItem("wsv_name", newName);
      if (walletAddress) {
        syncUserWithBackend(walletAddress, newRole, newName);
      }
    }
  };

  const updateProfileName = (newName: string) => {
    setName(newName);
    localStorage.setItem("wsv_name", newName);
    if (walletAddress) {
      syncUserWithBackend(walletAddress, role, newName);
    }
  };

  const syncUserWithBackend = async (address: string, userRole: UserRole, userName: string) => {
    try {
      await fetch("/api/auth/wallet", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          walletAddress: address,
          role: userRole,
          name: userName,
        }),
      });
    } catch (error) {
      console.error("Failed to sync user with backend:", error);
    }
  };

  return (
    <WalletContext.Provider
      value={{
        isConnected,
        walletAddress,
        role,
        name,
        isSimulated,
        connectRealWallet,
        connectSimulatedWallet,
        disconnectWallet,
        switchRole,
        updateProfileName,
      }}
    >
      {children}
    </WalletContext.Provider>
  );
};

export const useWallet = () => {
  const context = useContext(WalletContext);
  if (context === undefined) {
    throw new Error("useWallet must be used within a WalletProvider");
  }
  return context;
};

// Declaring window.ethereum type for TypeScript
declare global {
  interface Window {
    ethereum?: {
      request: (args: { method: string; params?: any[] }) => Promise<any>;
    };
  }
}
