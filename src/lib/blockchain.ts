import { ethers } from "ethers";

// ABI for the CredentialRegistry contract
const CONTRACT_ABI = [
  "function issueCredential(string calldata _credentialId, address _recipient, string calldata _skillName, uint256 _expiryDate, bytes32 _documentHash, string calldata _ipfsCID) external",
  "function revokeCredential(string calldata _credentialId, string calldata _reason) external",
  "function getCredential(string calldata _credentialId) external view returns (string memory, address, address, string memory, uint256, uint256, bytes32, string memory, uint8)",
  "function isCredentialValid(string calldata _credentialId, bytes32 _documentHash) external view returns (bool)",
  "function isIssuerAuthorized(address _issuer) external view returns (bool)",
  "function setIssuerAuthorization(address _issuer, bool _status) external"
];

// Address where contract might be deployed locally (placeholder)
const LOCAL_CONTRACT_ADDRESS = "0x5FbDB2315678afecb367f032d93F642f64180aa3";

/**
 * Checks if a local Hardhat node is online.
 */
async function getJsonRpcProvider(): Promise<ethers.JsonRpcProvider | null> {
  try {
    const provider = new ethers.JsonRpcProvider("http://127.0.0.1:8545");
    // Quick test query to check connection
    await provider.getNetwork();
    return provider;
  } catch (error) {
    return null;
  }
}

export interface BlockchainTxResult {
  success: boolean;
  txHash: string;
  network: string;
  onChain: boolean;
  error?: string;
}

/**
 * Registers a credential on-chain or simulates it in a DB ledger.
 */
export async function registerCredentialOnChain(params: {
  credentialId: string;
  recipientWallet: string;
  skillName: string;
  expiryDate?: Date;
  documentHash: string;
  ipfsCID: string;
  issuerPrivateKey?: string; // Optional private key if connecting via server-wallet
}): Promise<BlockchainTxResult> {
  const provider = await getJsonRpcProvider();
  const networkName = process.env.NEXT_PUBLIC_BLOCKCHAIN_NETWORK || "Base Sepolia";
  
  if (provider) {
    try {
      // If a local node is online, try to interact with the local deployed contract
      const signer = params.issuerPrivateKey
        ? new ethers.Wallet(params.issuerPrivateKey, provider)
        : await provider.getSigner(); // Fallback to first hardhat account
      
      const contract = new ethers.Contract(LOCAL_CONTRACT_ADDRESS, CONTRACT_ABI, signer);
      
      const expiryTimestamp = params.expiryDate ? Math.floor(params.expiryDate.getTime() / 1000) : 0;
      
      const tx = await contract.issueCredential(
        params.credentialId,
        params.recipientWallet,
        params.skillName,
        expiryTimestamp,
        params.documentHash,
        params.ipfsCID
      );
      
      const receipt = await tx.wait();
      return {
        success: true,
        txHash: receipt.hash,
        network: "Hardhat Localhost (1337)",
        onChain: true,
      };
    } catch (error: any) {
      console.warn("Contract transaction failed, falling back to simulated blockchain:", error.message);
      // Fall through to mock simulation
    }
  }

  // Fallback / Simulated Blockchain
  const mockTxHash = "0x" + crypto.randomUUID().replace(/-/g, "") + "f82a";
  return {
    success: true,
    txHash: mockTxHash,
    network: networkName,
    onChain: false,
  };
}

/**
 * Revokes a credential on-chain or simulates it.
 */
export async function revokeCredentialOnChain(
  credentialId: string,
  reason: string,
  issuerPrivateKey?: string
): Promise<BlockchainTxResult> {
  const provider = await getJsonRpcProvider();
  const networkName = process.env.NEXT_PUBLIC_BLOCKCHAIN_NETWORK || "Base Sepolia";
  
  if (provider) {
    try {
      const signer = issuerPrivateKey
        ? new ethers.Wallet(issuerPrivateKey, provider)
        : await provider.getSigner();
        
      const contract = new ethers.Contract(LOCAL_CONTRACT_ADDRESS, CONTRACT_ABI, signer);
      
      const tx = await contract.revokeCredential(credentialId, reason);
      const receipt = await tx.wait();
      
      return {
        success: true,
        txHash: receipt.hash,
        network: "Hardhat Localhost (1337)",
        onChain: true,
      };
    } catch (error: any) {
      console.warn("Contract revocation failed, falling back to simulation:", error.message);
    }
  }

  // Fallback / Simulated Blockchain
  const mockTxHash = "0x" + crypto.randomUUID().replace(/-/g, "") + "b24c";
  return {
    success: true,
    txHash: mockTxHash,
    network: networkName,
    onChain: false,
  };
}
