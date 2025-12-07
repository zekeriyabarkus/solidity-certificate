// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/**
 * @title CertificateRegistry
 * @author Abdullah Zekeriya Barkuş - 221229024 (KTÜN Yazılım Mühendisliği)
 * @notice Dijital Dönüşüme Giriş Dersi - Blockchain Sertifika Doğrulama Sistemi
 * @dev KVKK uyumlu - Zincire kişisel veri yazılmaz, sadece hash tutulur
 */
contract CertificateRegistry {
    address public owner;

    struct Certificate {
        bytes32 id;           // Rastgele/UUID benzeri benzersiz kimlik
        bytes32 holderHash;   // (ogrNo + adSoyad + salt) alanlarının keccak256 özeti
        string  title;        // Sertifika/rozet adı
        string  issuer;       // Kurum/birim adı
        uint64  issuedAt;     // Unix epoch (saniye) - veriliş tarihi
        uint64  expiresAt;    // Unix epoch (saniye) - 0 ise süresiz
        bool    revoked;      // İptal durumu
    }

    // Sertifika ID -> Sertifika bilgisi eşlemesi
    mapping(bytes32 => Certificate) public certificates;

    // Olaylar (Events) - İşlemlerin izlenebilirliği için
    event CertificateIssued(
        bytes32 indexed id, 
        bytes32 indexed holderHash, 
        string title, 
        string issuer, 
        uint64 issuedAt, 
        uint64 expiresAt
    );
    
    event CertificateRevoked(
        bytes32 indexed id, 
        uint64 revokedAt
    );

    // Sadece kontrat sahibi çağırabilir
    modifier onlyOwner() {
        require(msg.sender == owner, "CertificateRegistry: Sadece yetkili ihracchi bu islemi yapabilir");
        _;
    }

    /**
     * @notice Kontratı dağıtan adres sahip olur
     */
    constructor() {
        owner = msg.sender;
    }

    /**
     * @notice Yeni sertifika verir
     * @param id Benzersiz sertifika kimliği (bytes32)
     * @param holderHash Sahip bilgilerinin hash'i (ogrNo|adSoyad|salt)
     * @param title Sertifika başlığı
     * @param issuer Veren kurum
     * @param expiresAt Son kullanma tarihi (0 = süresiz)
     */
    function issue(
        bytes32 id,
        bytes32 holderHash,
        string calldata title,
        string calldata issuer,
        uint64 expiresAt
    ) external onlyOwner {
        require(certificates[id].issuedAt == 0, "CertificateRegistry: Bu ID ile sertifika zaten mevcut");
        require(id != bytes32(0), "CertificateRegistry: Gecersiz sertifika ID");
        require(holderHash != bytes32(0), "CertificateRegistry: Gecersiz holder hash");
        require(bytes(title).length > 0, "CertificateRegistry: Baslik bos olamaz");
        require(bytes(issuer).length > 0, "CertificateRegistry: Veren kurum bos olamaz");
        
        certificates[id] = Certificate({
            id: id,
            holderHash: holderHash,
            title: title,
            issuer: issuer,
            issuedAt: uint64(block.timestamp),
            expiresAt: expiresAt,
            revoked: false
        });
        
        emit CertificateIssued(id, holderHash, title, issuer, uint64(block.timestamp), expiresAt);
    }

    /**
     * @notice Sertifikayı iptal eder
     * @param id İptal edilecek sertifika ID'si
     */
    function revoke(bytes32 id) external onlyOwner {
        Certificate storage cert = certificates[id];
        require(cert.issuedAt != 0, "CertificateRegistry: Sertifika bulunamadi");
        require(!cert.revoked, "CertificateRegistry: Sertifika zaten iptal edilmis");
        
        cert.revoked = true;
        emit CertificateRevoked(id, uint64(block.timestamp));
    }

    /**
     * @notice Sertifikayı doğrular
     * @param id Sertifika ID'si
     * @param holderHash Doğrulanacak kişinin hash'i
     * @return valid Sertifika geçerli mi
     * @return isRevoked Sertifika iptal edilmiş mi
     * @return issuedAt Veriliş tarihi
     * @return expiresAt Son kullanma tarihi
     * @return title Sertifika başlığı
     * @return issuer Veren kurum
     */
    function verify(bytes32 id, bytes32 holderHash)
        external
        view
        returns (
            bool valid,
            bool isRevoked,
            uint64 issuedAt,
            uint64 expiresAt,
            string memory title,
            string memory issuer
        )
    {
        Certificate memory cert = certificates[id];
        
        // Sertifika mevcut değilse
        if (cert.issuedAt == 0) {
            return (false, false, 0, 0, "", "");
        }
        
        // Geçerlilik kontrolü:
        // 1. İptal edilmemiş olmalı
        // 2. Holder hash eşleşmeli
        // 3. Süresi dolmamış olmalı (expiresAt=0 ise süresiz)
        bool isValid = !cert.revoked && 
                       cert.holderHash == holderHash && 
                       (cert.expiresAt == 0 || cert.expiresAt >= block.timestamp);
        
        return (isValid, cert.revoked, cert.issuedAt, cert.expiresAt, cert.title, cert.issuer);
    }

    /**
     * @notice Sertifika bilgilerini getirir (hash doğrulaması olmadan)
     * @param id Sertifika ID'si
     * @return Sertifika struct'ı
     */
    function getCertificate(bytes32 id) external view returns (Certificate memory) {
        return certificates[id];
    }

    /**
     * @notice Sertifikanın var olup olmadığını kontrol eder
     * @param id Sertifika ID'si
     * @return exists Sertifika mevcut mu
     */
    function exists(bytes32 id) external view returns (bool) {
        return certificates[id].issuedAt != 0;
    }
}
