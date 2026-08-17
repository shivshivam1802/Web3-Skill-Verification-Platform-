// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/access/Ownable.sol";

contract CredentialRegistry is Ownable {
    
    enum Status { ISSUED, ACTIVE, VERIFIED, EXPIRED, REVOKED }

    struct Credential {
        string credentialId;
        address recipient;
        address issuer;
        string skillName;
        uint256 issueDate;
        uint256 expiryDate;
        bytes32 documentHash;
        string ipfsCID;
        Status status;
    }

    mapping(string => Credential) private credentials;
    mapping(address => bool) private authorizedIssuers;
    mapping(string => bool) private revokedCredentials;
    
    event CredentialIssued(string indexed credentialId, address indexed recipient, address indexed issuer, string skillName, bytes32 documentHash, string ipfsCID);
    event CredentialRevoked(string indexed credentialId, address indexed issuer, string reason);
    event IssuerAuthorized(address indexed issuer, bool status);

    modifier onlyIssuer() {
        require(authorizedIssuers[msg.sender] || msg.sender == owner(), "Not an authorized issuer");
        _;
    }

    constructor() Ownable(msg.sender) {
        authorizedIssuers[msg.sender] = true;
    }

    function setIssuerAuthorization(address _issuer, bool _status) external onlyOwner {
        authorizedIssuers[_issuer] = _status;
        emit IssuerAuthorized(_issuer, _status);
    }

    function isIssuerAuthorized(address _issuer) external view returns (bool) {
        return authorizedIssuers[_issuer] || _issuer == owner();
    }

    function issueCredential(
        string calldata _credentialId,
        address _recipient,
        string calldata _skillName,
        uint256 _expiryDate,
        bytes32 _documentHash,
        string calldata _ipfsCID
    ) external onlyIssuer {
        require(credentials[_credentialId].issueDate == 0, "Credential already exists");
        
        credentials[_credentialId] = Credential({
            credentialId: _credentialId,
            recipient: _recipient,
            issuer: msg.sender,
            skillName: _skillName,
            issueDate: block.timestamp,
            expiryDate: _expiryDate,
            documentHash: _documentHash,
            ipfsCID: _ipfsCID,
            status: Status.ACTIVE
        });

        emit CredentialIssued(_credentialId, _recipient, msg.sender, _skillName, _documentHash, _ipfsCID);
    }

    function revokeCredential(string calldata _credentialId, string calldata _reason) external {
        Credential storage cred = credentials[_credentialId];
        require(cred.issueDate > 0, "Credential does not exist");
        require(cred.issuer == msg.sender || msg.sender == owner(), "Not the original issuer or owner");
        
        cred.status = Status.REVOKED;
        revokedCredentials[_credentialId] = true;
        
        emit CredentialRevoked(_credentialId, msg.sender, _reason);
    }

    function getCredential(string calldata _credentialId) external view returns (
        string memory credentialId,
        address recipient,
        address issuer,
        string memory skillName,
        uint256 issueDate,
        uint256 expiryDate,
        bytes32 documentHash,
        string memory ipfsCID,
        Status status
    ) {
        Credential memory cred = credentials[_credentialId];
        require(cred.issueDate > 0, "Credential not found");
        return (
            cred.credentialId,
            cred.recipient,
            cred.issuer,
            cred.skillName,
            cred.issueDate,
            cred.expiryDate,
            cred.documentHash,
            cred.ipfsCID,
            cred.status
        );
    }

    function isCredentialValid(string calldata _credentialId, bytes32 _documentHash) external view returns (bool) {
        Credential memory cred = credentials[_credentialId];
        if (cred.issueDate == 0) return false;
        if (cred.status != Status.ACTIVE && cred.status != Status.VERIFIED) return false;
        if (cred.expiryDate > 0 && block.timestamp > cred.expiryDate) return false;
        if (cred.documentHash != _documentHash) return false;
        return true;
    }
}
