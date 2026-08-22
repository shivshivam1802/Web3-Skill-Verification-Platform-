import crypto from "crypto";
import fs from "fs";
import path from "path";

export interface IPFSMetadata {
  credentialId: string;
  recipientWallet: string;
  issuerName: string;
  issuerWallet: string;
  skillName: string;
  documentHash: string;
  issueDate: string;
  expiryDate?: string;
  aiScore: number;
}

/**
 * Calculates SHA-256 hash of a file buffer.
 */
export function calculateDocumentHash(fileBuffer: Buffer): string {
  return "0x" + crypto.createHash("sha256").update(fileBuffer).digest("hex");
}

/**
 * Simulates uploading certificate file and metadata to IPFS.
 * Writes JSON file to `public/ipfs/<cid>.json` for client retrieval.
 */
export async function uploadToIPFS(
  fileBuffer: Buffer,
  fileName: string,
  metadata: Omit<IPFSMetadata, "documentHash">
): Promise<{ cid: string; documentHash: string; ipfsUrl: string }> {
  const documentHash = calculateDocumentHash(fileBuffer);
  
  // Generate a mock CID using double hashing of metadata properties
  const cidHash = crypto.createHash("sha256").update(documentHash + metadata.credentialId).digest("hex").substring(0, 32);
  const cid = `bafybeihash${cidHash}x7y`;

  const fullMetadata: IPFSMetadata = {
    ...metadata,
    documentHash,
  };

  // Ensure public/ipfs directory exists
  const ipfsDir = path.join(process.cwd(), "public", "ipfs");
  if (!fs.existsSync(ipfsDir)) {
    fs.mkdirSync(ipfsDir, { recursive: true });
  }

  // Write metadata JSON to the local mock IPFS directory
  fs.writeFileSync(
    path.join(ipfsDir, `${cid}.json`),
    JSON.stringify(fullMetadata, null, 2)
  );

  // Write the file itself as copy
  const fileExtension = path.extname(fileName) || ".png";
  fs.writeFileSync(
    path.join(ipfsDir, `${cid}${fileExtension}`),
    fileBuffer
  );

  return {
    cid,
    documentHash,
    ipfsUrl: `/ipfs/${cid}.json`,
  };
}
