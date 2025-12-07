/**
 * CertificateRegistry Test Suite
 * @author Abdullah Zekeriya Barkuş - 221229024 (KTÜN Yazılım Mühendisliği)
 * @description Akıllı kontrat için kapsamlı birim testleri
 */

const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("CertificateRegistry", function () {
    let registry;
    let owner;
    let user1;
    let user2;

    // Test verileri
    const sampleCertId = ethers.keccak256(ethers.toUtf8Bytes("CERT-001"));
    const sampleHolderHash = ethers.keccak256(ethers.toUtf8Bytes("221229024|ABDULLAH ZEKERIYA BARKUS|random-salt-123"));
    const sampleTitle = "Blockchain Geliştirici Sertifikası";
    const sampleIssuer = "Konya Teknik Üniversitesi";

    beforeEach(async function () {
        // Her test öncesi kontratı yeniden dağıt
        [owner, user1, user2] = await ethers.getSigners();
        
        const CertificateRegistry = await ethers.getContractFactory("CertificateRegistry");
        registry = await CertificateRegistry.deploy();
        await registry.waitForDeployment();
    });

    // ==================== DEPLOYMENT TESTLERİ ====================
    describe("Deployment (Dağıtım)", function () {
        it("Kontrat sahibi doğru atanmalı", async function () {
            expect(await registry.owner()).to.equal(owner.address);
        });

        it("Başlangıçta sertifika olmamalı", async function () {
            const exists = await registry.exists(sampleCertId);
            expect(exists).to.be.false;
        });
    });

    // ==================== SERTIFIKA VERME TESTLERİ ====================
    describe("Issue (Sertifika Verme)", function () {
        it("Sahip yeni sertifika verebilmeli", async function () {
            const tx = await registry.issue(
                sampleCertId,
                sampleHolderHash,
                sampleTitle,
                sampleIssuer,
                0 // Süresiz
            );

            await expect(tx)
                .to.emit(registry, "CertificateIssued")
                .withArgs(
                    sampleCertId,
                    sampleHolderHash,
                    sampleTitle,
                    sampleIssuer,
                    (value) => value > 0, // issuedAt
                    0 // expiresAt
                );

            // Sertifikanın varlığını kontrol et
            expect(await registry.exists(sampleCertId)).to.be.true;
        });

        it("Aynı ID ile iki sertifika verilemez", async function () {
            await registry.issue(sampleCertId, sampleHolderHash, sampleTitle, sampleIssuer, 0);

            await expect(
                registry.issue(sampleCertId, sampleHolderHash, "Başka Sertifika", sampleIssuer, 0)
            ).to.be.revertedWith("CertificateRegistry: Bu ID ile sertifika zaten mevcut");
        });

        it("Sahip olmayan sertifika veremez", async function () {
            await expect(
                registry.connect(user1).issue(sampleCertId, sampleHolderHash, sampleTitle, sampleIssuer, 0)
            ).to.be.revertedWith("CertificateRegistry: Sadece yetkili ihracchi bu islemi yapabilir");
        });

        it("Boş sertifika ID kabul edilmemeli", async function () {
            await expect(
                registry.issue(ethers.ZeroHash, sampleHolderHash, sampleTitle, sampleIssuer, 0)
            ).to.be.revertedWith("CertificateRegistry: Gecersiz sertifika ID");
        });

        it("Boş holder hash kabul edilmemeli", async function () {
            await expect(
                registry.issue(sampleCertId, ethers.ZeroHash, sampleTitle, sampleIssuer, 0)
            ).to.be.revertedWith("CertificateRegistry: Gecersiz holder hash");
        });

        it("Boş başlık kabul edilmemeli", async function () {
            await expect(
                registry.issue(sampleCertId, sampleHolderHash, "", sampleIssuer, 0)
            ).to.be.revertedWith("CertificateRegistry: Baslik bos olamaz");
        });

        it("Boş kurum kabul edilmemeli", async function () {
            await expect(
                registry.issue(sampleCertId, sampleHolderHash, sampleTitle, "", 0)
            ).to.be.revertedWith("CertificateRegistry: Veren kurum bos olamaz");
        });

        it("Son kullanma tarihi ile sertifika verilebilmeli", async function () {
            const futureDate = Math.floor(Date.now() / 1000) + 365 * 24 * 60 * 60; // 1 yıl sonra
            
            await registry.issue(sampleCertId, sampleHolderHash, sampleTitle, sampleIssuer, futureDate);
            
            const cert = await registry.getCertificate(sampleCertId);
            expect(cert.expiresAt).to.equal(futureDate);
        });
    });

    // ==================== DOĞRULAMA TESTLERİ ====================
    describe("Verify (Doğrulama)", function () {
        beforeEach(async function () {
            // Her test öncesi örnek sertifika ver
            await registry.issue(sampleCertId, sampleHolderHash, sampleTitle, sampleIssuer, 0);
        });

        it("Geçerli sertifika doğrulanabilmeli", async function () {
            const [valid, isRevoked, issuedAt, expiresAt, title, issuer] = 
                await registry.verify(sampleCertId, sampleHolderHash);

            expect(valid).to.be.true;
            expect(isRevoked).to.be.false;
            expect(issuedAt).to.be.gt(0);
            expect(expiresAt).to.equal(0);
            expect(title).to.equal(sampleTitle);
            expect(issuer).to.equal(sampleIssuer);
        });

        it("Yanlış holder hash ile doğrulama başarısız olmalı", async function () {
            const wrongHash = ethers.keccak256(ethers.toUtf8Bytes("YANLIS-HASH"));
            const [valid, , , , , ] = await registry.verify(sampleCertId, wrongHash);

            expect(valid).to.be.false;
        });

        it("Mevcut olmayan sertifika doğrulaması başarısız olmalı", async function () {
            const fakeId = ethers.keccak256(ethers.toUtf8Bytes("FAKE-CERT"));
            const [valid, isRevoked, issuedAt, , title, issuer] = 
                await registry.verify(fakeId, sampleHolderHash);

            expect(valid).to.be.false;
            expect(isRevoked).to.be.false;
            expect(issuedAt).to.equal(0);
            expect(title).to.equal("");
            expect(issuer).to.equal("");
        });

        it("Herkes sertifika doğrulayabilmeli (public verify)", async function () {
            const [valid, , , , , ] = 
                await registry.connect(user1).verify(sampleCertId, sampleHolderHash);

            expect(valid).to.be.true;
        });
    });

    // ==================== İPTAL TESTLERİ ====================
    describe("Revoke (İptal)", function () {
        beforeEach(async function () {
            await registry.issue(sampleCertId, sampleHolderHash, sampleTitle, sampleIssuer, 0);
        });

        it("Sahip sertifikayı iptal edebilmeli", async function () {
            const tx = await registry.revoke(sampleCertId);

            await expect(tx)
                .to.emit(registry, "CertificateRevoked")
                .withArgs(sampleCertId, (value) => value > 0);

            // İptal sonrası doğrulama başarısız olmalı
            const [valid, isRevoked] = await registry.verify(sampleCertId, sampleHolderHash);
            expect(valid).to.be.false;
            expect(isRevoked).to.be.true;
        });

        it("Sahip olmayan iptal edemez", async function () {
            await expect(
                registry.connect(user1).revoke(sampleCertId)
            ).to.be.revertedWith("CertificateRegistry: Sadece yetkili ihracchi bu islemi yapabilir");
        });

        it("Mevcut olmayan sertifika iptal edilemez", async function () {
            const fakeId = ethers.keccak256(ethers.toUtf8Bytes("FAKE"));
            
            await expect(
                registry.revoke(fakeId)
            ).to.be.revertedWith("CertificateRegistry: Sertifika bulunamadi");
        });

        it("Zaten iptal edilmiş sertifika tekrar iptal edilemez", async function () {
            await registry.revoke(sampleCertId);

            await expect(
                registry.revoke(sampleCertId)
            ).to.be.revertedWith("CertificateRegistry: Sertifika zaten iptal edilmis");
        });
    });

    // ==================== SÜRE DOLUMU TESTLERİ ====================
    describe("Expiration (Süre Dolumu)", function () {
        it("Süresi dolmuş sertifika geçersiz olmalı", async function () {
            // Geçmiş tarihli sertifika (1 saniye önce)
            const pastDate = Math.floor(Date.now() / 1000) - 1;
            
            await registry.issue(sampleCertId, sampleHolderHash, sampleTitle, sampleIssuer, pastDate);
            
            const [valid] = await registry.verify(sampleCertId, sampleHolderHash);
            expect(valid).to.be.false;
        });

        it("Süresiz sertifika (expiresAt=0) her zaman geçerli olmalı", async function () {
            await registry.issue(sampleCertId, sampleHolderHash, sampleTitle, sampleIssuer, 0);
            
            const [valid] = await registry.verify(sampleCertId, sampleHolderHash);
            expect(valid).to.be.true;
        });
    });

    // ==================== YARDIMCI FONKSİYON TESTLERİ ====================
    describe("Helper Functions (Yardımcı Fonksiyonlar)", function () {
        it("getCertificate doğru bilgileri döndürmeli", async function () {
            await registry.issue(sampleCertId, sampleHolderHash, sampleTitle, sampleIssuer, 0);
            
            const cert = await registry.getCertificate(sampleCertId);
            
            expect(cert.id).to.equal(sampleCertId);
            expect(cert.holderHash).to.equal(sampleHolderHash);
            expect(cert.title).to.equal(sampleTitle);
            expect(cert.issuer).to.equal(sampleIssuer);
            expect(cert.revoked).to.be.false;
        });

        it("exists fonksiyonu doğru çalışmalı", async function () {
            expect(await registry.exists(sampleCertId)).to.be.false;
            
            await registry.issue(sampleCertId, sampleHolderHash, sampleTitle, sampleIssuer, 0);
            
            expect(await registry.exists(sampleCertId)).to.be.true;
        });
    });
});
