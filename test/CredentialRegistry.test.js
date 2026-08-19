const { expect } = require("chai");
const { ethers } = require("hardhat");
const { loadFixture } = require("@nomicfoundation/hardhat-network-helpers");

describe("CredentialRegistry", function () {
  async function deployFixture() {
    const [owner, issuer, recipient, unauthorized] = await ethers.getSigners();
    const CredentialRegistry = await ethers.getContractFactory("CredentialRegistry");
    const registry = await CredentialRegistry.deploy();

    // Set issuer authorization
    await registry.setIssuerAuthorization(issuer.address, true);

    return { registry, owner, issuer, recipient, unauthorized };
  }

  describe("Authorization", function () {
    it("Should authorize the owner as issuer by default", async function () {
      const { registry, owner } = await loadFixture(deployFixture);
      expect(await registry.isIssuerAuthorized(owner.address)).to.be.true;
    });

    it("Should allow the owner to authorize new issuers", async function () {
      const { registry, issuer } = await loadFixture(deployFixture);
      expect(await registry.isIssuerAuthorized(issuer.address)).to.be.true;
    });

    it("Should block unauthorized addresses from issuing credentials", async function () {
      const { registry, recipient, unauthorized } = await loadFixture(deployFixture);
      const documentHash = ethers.keccak256(ethers.toUtf8Bytes("Test Doc"));
      
      await expect(
        registry.connect(unauthorized).issueCredential(
          "SKILL-2026-TEST",
          recipient.address,
          "Solidity Development",
          0,
          documentHash,
          "bafy-mock-cid"
        )
      ).to.be.revertedWith("Not an authorized issuer");
    });
  });

  describe("Credential Lifecycle", function () {
    it("Should allow authorized issuers to issue credentials", async function () {
      const { registry, issuer, recipient } = await loadFixture(deployFixture);
      const documentHash = ethers.keccak256(ethers.toUtf8Bytes("Document Data"));

      await expect(
        registry.connect(issuer).issueCredential(
          "SKILL-2026-001",
          recipient.address,
          "Solidity Development",
          0,
          documentHash,
          "bafy-mock-cid"
        )
      ).to.emit(registry, "CredentialIssued");

      const cred = await registry.getCredential("SKILL-2026-001");
      expect(cred.credentialId).to.equal("SKILL-2026-001");
      expect(cred.recipient).to.equal(recipient.address);
      expect(cred.issuer).to.equal(issuer.address);
      expect(cred.skillName).to.equal("Solidity Development");
      expect(cred.documentHash).to.equal(documentHash);
      expect(cred.ipfsCID).to.equal("bafy-mock-cid");
      expect(cred.status).to.equal(1); // Status.ACTIVE (which is index 1 because ISSUED=0, ACTIVE=1)
    });

    it("Should prevent duplicate credential IDs", async function () {
      const { registry, issuer, recipient } = await loadFixture(deployFixture);
      const documentHash = ethers.keccak256(ethers.toUtf8Bytes("Document Data"));

      await registry.connect(issuer).issueCredential(
        "SKILL-2026-001",
        recipient.address,
        "Solidity Development",
        0,
        documentHash,
        "bafy-mock-cid"
      );

      await expect(
        registry.connect(issuer).issueCredential(
          "SKILL-2026-001",
          recipient.address,
          "Solidity Development",
          0,
          documentHash,
          "bafy-mock-cid"
        )
      ).to.be.revertedWith("Credential already exists");
    });

    it("Should validate credentials with correct document hashes", async function () {
      const { registry, issuer, recipient } = await loadFixture(deployFixture);
      const documentHash = ethers.keccak256(ethers.toUtf8Bytes("Document Data"));
      const wrongHash = ethers.keccak256(ethers.toUtf8Bytes("Different Data"));

      await registry.connect(issuer).issueCredential(
        "SKILL-2026-001",
        recipient.address,
        "Solidity Development",
        0,
        documentHash,
        "bafy-mock-cid"
      );

      expect(await registry.isCredentialValid("SKILL-2026-001", documentHash)).to.be.true;
      expect(await registry.isCredentialValid("SKILL-2026-001", wrongHash)).to.be.false;
    });

    it("Should allow the issuer or owner to revoke credentials", async function () {
      const { registry, issuer, recipient } = await loadFixture(deployFixture);
      const documentHash = ethers.keccak256(ethers.toUtf8Bytes("Document Data"));

      await registry.connect(issuer).issueCredential(
        "SKILL-2026-001",
        recipient.address,
        "Solidity Development",
        0,
        documentHash,
        "bafy-mock-cid"
      );

      await expect(
        registry.connect(issuer).revokeCredential("SKILL-2026-001", "Completed internship early")
      ).to.emit(registry, "CredentialRevoked");

      const cred = await registry.getCredential("SKILL-2026-001");
      expect(cred.status).to.equal(4); // Status.REVOKED (index 4)
      expect(await registry.isCredentialValid("SKILL-2026-001", documentHash)).to.be.false;
    });

    it("Should prevent unauthorized revocation", async function () {
      const { registry, issuer, recipient, unauthorized } = await loadFixture(deployFixture);
      const documentHash = ethers.keccak256(ethers.toUtf8Bytes("Document Data"));

      await registry.connect(issuer).issueCredential(
        "SKILL-2026-001",
        recipient.address,
        "Solidity Development",
        0,
        documentHash,
        "bafy-mock-cid"
      );

      await expect(
        registry.connect(unauthorized).revokeCredential("SKILL-2026-001", "Unauthorized request")
      ).to.be.revertedWith("Not the original issuer or owner");
    });
  });
});
