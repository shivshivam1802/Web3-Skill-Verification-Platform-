# AuraVerify: Web3 Skill & Certificate Verification Platform

AuraVerify is a production-ready, full-stack Web3 professional network and credential verification platform. It allows universities, academies, bootcamps, and employers to issue, store, revoke, and inspect tamper-proof digital certificates and skills using blockchain technology and AI verification.

---

## 🌟 Key Features

1. **Decentralized Professional Identity:** Profile dashboards for professionals to list verified skills, GitHub projects, and work experience alongside on-chain certificate hashes.
2. **AI Certificate Parsing & OCR:** Automated OCR visual analysis that detects tampering risk, font inconsistencies, filename alerts, and candidate name mismatches.
3. **Smart Contract Registry:** On-chain `CredentialRegistry.sol` Solidity contract mapping cryptographic certificate hashes and IPFS CIDs to state addresses with instant revocation controls.
4. **Developer Role Switcher Console:** An interactive wallet toolbar to toggle profiles (Student, Issuer, Employer, Admin) out-of-the-box without gas tokens or browser extensions.
5. **Dynamic QR Codes & Public Search:** Individual certificate verification pages (with clickable IPFS CIDs and transaction hashes) reachable via scannable QR codes.
6. **Bulk CSV Credential Issuance:** Institutional uploads that batch-process credential deployments locally in loops.

---

## 🛠️ Tech Stack

- **Frontend:** Next.js (App Router), React, TypeScript, Tailwind CSS
- **Smart Contracts:** Solidity, Hardhat, Ethers.js
- **Database:** Prisma ORM, SQLite (`dev.db` for zero-setup local dev)
- **AI Engine:** Mock visual OCR heuristic parsing engine (swappable with vision endpoints)
- **Decentralized Storage:** Local simulated IPFS directory (`public/ipfs/`)

---

## 🚀 Local Development Setup

### 1. Installation
Clone the repository and install all packages:
```bash
npm install
```

### 2. Configure Environment
A `.env` file has been preconfigured. You can modify it or review `.env.example`:
```ini
DATABASE_URL="file:./dev.db"
NEXT_PUBLIC_BLOCKCHAIN_NETWORK="Base"
```

### 3. Setup SQLite Database & Seed Data
Initialize the database schemas and populate the demo data (includes student profile, verified skills, and demo credentials):
```bash
npx prisma generate
npx prisma db push
npx prisma db seed
```

### 4. Run Smart Contract Tests
Ensure Solidity contracts are verified:
```bash
npx hardhat test
```

### 5. Launch the Server
Start the development server:
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) to view the application.

---

## 📖 Smart Contract Architecture

The core registry uses `CredentialRegistry.sol` (with OpenZeppelin `Ownable` libraries):
- `issueCredential()`: Issues a unique certificate. Checks that the ID does not already exist, binds the hash, IPFS CID, and recipient address, and registers status as `ACTIVE`.
- `revokeCredential()`: Allows the original issuer to revoke a credential on-chain, rendering it invalid.
- `isCredentialValid()`: Cryptographically validates the certificate structure and checks whether the current timestamp exceeds the optional expiry date.

---

## ⚖️ Important Product Rule

**Blockchain Authenticity vs. Real-World Authenticity**

AuraVerify distinguishes between these two concepts:
- **Blockchain Authenticity:** Proves that a credential was issued by a specific wallet address and has not been altered after issuance.
- **Real-World Authenticity:** Relies on the trust weight of the Issuer wallet. An immutable record is only as good as the truthfulness of the signer. Therefore, the platform features a verified issuer registry approved by the Admin Dashboard.
