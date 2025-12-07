/**
 * CertificateRegistry CLI Client
 * @author Abdullah Zekeriya Barkuş - 221229024 (KTÜN Yazılım Mühendisliği)
 * @description Sertifika verme, doğrulama ve iptal işlemleri için CLI istemcisi
 */

const { ethers } = require("ethers");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

// ==================== .ENV DOSYASINI OKU ====================
const envPath = path.join(__dirname, ".env");
if (fs.existsSync(envPath)) {
    const envContent = fs.readFileSync(envPath, "utf8");
    envContent.split("\n").forEach(line => {
        const trimmed = line.trim();
        if (trimmed && !trimmed.startsWith("#")) {
            const [key, ...valueParts] = trimmed.split("=");
            const value = valueParts.join("=").trim();
            if (key && value && !process.env[key.trim()]) {
                process.env[key.trim()] = value;
            }
        }
    });
}

// ==================== YAPILANDIRMA ====================
const RPC_URL = process.env.RPC_URL || "http://localhost:8545";
const CONTRACT_ADDRESS = process.env.CONTRACT_ADDRESS || null;

// ABI dosyasını oku
let contractAbi;
try {
    const abiFile = JSON.parse(fs.readFileSync(path.join(__dirname, "abi", "CertificateRegistry.json"), "utf8"));
    contractAbi = abiFile.abi;
} catch (error) {
    console.error("⚠️  ABI dosyası okunamadı. Önce kontratı deploy edin.");
}

// ==================== YARDIMCI FONKSİYONLAR ====================

/**
 * Holder hash oluşturur (KVKK uyumlu)
 * @param {string} ogrNo - Öğrenci numarası
 * @param {string} adSoyad - Ad soyad
 * @param {string} salt - Rastgele tuz değeri
 * @returns {string} keccak256 hash
 */
function createHolderHash(ogrNo, adSoyad, salt) {
    const payload = `${ogrNo}|${adSoyad.toUpperCase().trim()}|${salt}`;
    return ethers.keccak256(ethers.toUtf8Bytes(payload));
}

/**
 * Rastgele salt üretir
 * @returns {string} 32 karakterlik hex string
 */
function generateSalt() {
    return crypto.randomBytes(16).toString("hex");
}

/**
 * Benzersiz sertifika ID'si üretir
 * @returns {string} bytes32 formatında ID
 */
function generateCertificateId() {
    const uuid = crypto.randomUUID();
    return ethers.keccak256(ethers.toUtf8Bytes(uuid));
}

/**
 * Unix timestamp'i okunabilir tarihe çevirir
 * @param {number} timestamp - Unix timestamp (saniye)
 * @returns {string} Okunabilir tarih
 */
function formatDate(timestamp) {
    if (timestamp === 0n || timestamp === 0) return "Süresiz";
    return new Date(Number(timestamp) * 1000).toLocaleString("tr-TR");
}

/**
 * Provider ve signer oluşturur
 */
async function getProviderAndSigner() {
    const provider = new ethers.JsonRpcProvider(RPC_URL);
    
    // Ganache'ın ilk hesabını kullan
    const signer = await provider.getSigner(0);
    
    return { provider, signer };
}

/**
 * Kontrat instance'ı oluşturur
 */
async function getContract(readonly = false) {
    const { provider, signer } = await getProviderAndSigner();
    
    if (!CONTRACT_ADDRESS) {
        throw new Error("Kontrat adresi ayarlanmamış. client/.env dosyasındaki CONTRACT_ADDRESS değerini güncelleyin.");
    }
    
    return new ethers.Contract(
        CONTRACT_ADDRESS,
        contractAbi,
        readonly ? provider : signer
    );
}

// ==================== KOMUTLAR ====================

/**
 * Yeni sertifika verir
 */
async function issueCertificate(ogrNo, adSoyad, title, issuer, expiresAt = 0) {
    console.log("\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
    console.log("📜 YENİ SERTİFİKA VERİLİYOR");
    console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");

    const contract = await getContract();
    
    // Salt ve hash oluştur
    const salt = generateSalt();
    const holderHash = createHolderHash(ogrNo, adSoyad, salt);
    const certId = generateCertificateId();
    
    console.log("\n📋 Sertifika Bilgileri:");
    console.log(`   Öğrenci No   : ${ogrNo}`);
    console.log(`   Ad Soyad     : ${adSoyad}`);
    console.log(`   Başlık       : ${title}`);
    console.log(`   Veren Kurum  : ${issuer}`);
    console.log(`   Son Kullanma : ${expiresAt === 0 ? "Süresiz" : formatDate(expiresAt)}`);
    
    console.log("\n🔐 Güvenlik Bilgileri (KVKK Uyumlu):");
    console.log(`   Salt (GİZLİ - Saklanmalı) : ${salt}`);
    console.log(`   Holder Hash               : ${holderHash}`);
    console.log(`   Sertifika ID              : ${certId}`);

    try {
        console.log("\n⏳ Blockchain'e yazılıyor...");
        const tx = await contract.issue(certId, holderHash, title, issuer, expiresAt);
        const receipt = await tx.wait();
        
        console.log("\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
        console.log("✅ SERTİFİKA BAŞARIYLA VERİLDİ!");
        console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
        console.log(`   TX Hash      : ${receipt.hash}`);
        console.log(`   Block        : ${receipt.blockNumber}`);
        console.log(`   Gas Kullanım : ${receipt.gasUsed.toString()}`);
        
        console.log("\n📌 ÖNEMLİ: Aşağıdaki bilgileri saklayın!");
        console.log("─────────────────────────────────────────────────────────────────");
        console.log(`   Sertifika ID : ${certId}`);
        console.log(`   Salt         : ${salt}`);
        console.log("─────────────────────────────────────────────────────────────────");
        console.log("   Bu bilgiler olmadan sertifika doğrulanamaz!\n");
        
        return { certId, salt, holderHash, txHash: receipt.hash };
    } catch (error) {
        console.error("\n❌ Hata:", error.message);
        throw error;
    }
}

/**
 * Sertifika doğrular
 */
async function verifyCertificate(certId, ogrNo, adSoyad, salt) {
    console.log("\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
    console.log("🔍 SERTİFİKA DOĞRULANIYOR");
    console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");

    const contract = await getContract(true);
    
    // Hash oluştur
    const holderHash = createHolderHash(ogrNo, adSoyad, salt);
    
    console.log("\n📋 Doğrulama Bilgileri:");
    console.log(`   Sertifika ID : ${certId}`);
    console.log(`   Öğrenci No   : ${ogrNo}`);
    console.log(`   Ad Soyad     : ${adSoyad}`);
    console.log(`   Holder Hash  : ${holderHash}`);

    try {
        const [valid, isRevoked, issuedAt, expiresAt, title, issuer] = 
            await contract.verify(certId, holderHash);
        
        console.log("\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
        
        if (valid) {
            console.log("✅ SERTİFİKA GEÇERLİ!");
        } else if (isRevoked) {
            console.log("⚠️  SERTİFİKA İPTAL EDİLMİŞ!");
        } else if (issuedAt === 0n) {
            console.log("❌ SERTİFİKA BULUNAMADI!");
        } else {
            console.log("❌ SERTİFİKA GEÇERSİZ!");
        }
        
        console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
        
        if (issuedAt > 0n) {
            console.log("\n📜 Sertifika Detayları:");
            console.log(`   Başlık        : ${title}`);
            console.log(`   Veren Kurum   : ${issuer}`);
            console.log(`   Veriliş Tarihi: ${formatDate(issuedAt)}`);
            console.log(`   Son Kullanma  : ${formatDate(expiresAt)}`);
            console.log(`   İptal Durumu  : ${isRevoked ? "İptal Edilmiş ❌" : "Aktif ✅"}`);
        }
        
        console.log("");
        return { valid, isRevoked, issuedAt, expiresAt, title, issuer };
    } catch (error) {
        console.error("\n❌ Hata:", error.message);
        throw error;
    }
}

/**
 * Sertifika iptal eder
 */
async function revokeCertificate(certId) {
    console.log("\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
    console.log("🚫 SERTİFİKA İPTAL EDİLİYOR");
    console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");

    const contract = await getContract();
    
    console.log(`\n   Sertifika ID: ${certId}`);

    try {
        console.log("\n⏳ Blockchain'e yazılıyor...");
        const tx = await contract.revoke(certId);
        const receipt = await tx.wait();
        
        console.log("\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
        console.log("✅ SERTİFİKA BAŞARIYLA İPTAL EDİLDİ!");
        console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
        console.log(`   TX Hash      : ${receipt.hash}`);
        console.log(`   Block        : ${receipt.blockNumber}`);
        console.log("");
        
        return { txHash: receipt.hash };
    } catch (error) {
        console.error("\n❌ Hata:", error.message);
        throw error;
    }
}

/**
 * Sertifika bilgilerini getirir
 */
async function getCertificate(certId) {
    console.log("\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
    console.log("📋 SERTİFİKA BİLGİLERİ");
    console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");

    const contract = await getContract(true);

    try {
        const cert = await contract.getCertificate(certId);
        
        if (cert.issuedAt === 0n) {
            console.log("\n❌ Sertifika bulunamadı!\n");
            return null;
        }
        
        console.log(`\n   ID            : ${cert.id}`);
        console.log(`   Holder Hash   : ${cert.holderHash}`);
        console.log(`   Başlık        : ${cert.title}`);
        console.log(`   Veren Kurum   : ${cert.issuer}`);
        console.log(`   Veriliş Tarihi: ${formatDate(cert.issuedAt)}`);
        console.log(`   Son Kullanma  : ${formatDate(cert.expiresAt)}`);
        console.log(`   İptal Durumu  : ${cert.revoked ? "İptal Edilmiş ❌" : "Aktif ✅"}`);
        console.log("");
        
        return cert;
    } catch (error) {
        console.error("\n❌ Hata:", error.message);
        throw error;
    }
}

/**
 * Demo akışı - Tüm işlemleri gösterir
 */
async function runDemo() {
    console.log("\n╔════════════════════════════════════════════════════════════════╗");
    console.log("║     🎓 CertificateRegistry DEMO - Tam Akış Gösterimi          ║");
    console.log("║     KTÜN Yazılım Mühendisliği - 221229024                      ║");
    console.log("╚════════════════════════════════════════════════════════════════╝");

    // Test verileri
    const ogrNo = "221229024";
    const adSoyad = "Abdullah Zekeriya Barkuş";
    const title = "Blockchain Geliştirici Sertifikası";
    const issuer = "Konya Teknik Üniversitesi";

    console.log("\n\n🔸 ADIM 1: Yeni Sertifika Verme");
    console.log("─────────────────────────────────────────────────────────────────");
    
    const issueResult = await issueCertificate(ogrNo, adSoyad, title, issuer);
    
    // Kısa bekleme
    await new Promise(resolve => setTimeout(resolve, 1000));

    console.log("\n\n🔸 ADIM 2: Sertifika Doğrulama (Geçerli)");
    console.log("─────────────────────────────────────────────────────────────────");
    
    await verifyCertificate(issueResult.certId, ogrNo, adSoyad, issueResult.salt);
    
    console.log("\n\n🔸 ADIM 3: Yanlış Bilgiyle Doğrulama Denemesi");
    console.log("─────────────────────────────────────────────────────────────────");
    
    await verifyCertificate(issueResult.certId, "999999999", "Yanlış İsim", "yanlis-salt");

    console.log("\n\n🔸 ADIM 4: Sertifika İptal Etme");
    console.log("─────────────────────────────────────────────────────────────────");
    
    await revokeCertificate(issueResult.certId);
    
    // Kısa bekleme
    await new Promise(resolve => setTimeout(resolve, 1000));

    console.log("\n\n🔸 ADIM 5: İptal Edilmiş Sertifika Doğrulama");
    console.log("─────────────────────────────────────────────────────────────────");
    
    await verifyCertificate(issueResult.certId, ogrNo, adSoyad, issueResult.salt);

    console.log("\n╔════════════════════════════════════════════════════════════════╗");
    console.log("║                    🎉 DEMO TAMAMLANDI!                         ║");
    console.log("╚════════════════════════════════════════════════════════════════╝\n");
}

/**
 * Yardım mesajını gösterir
 */
function showHelp() {
    console.log(`
╔════════════════════════════════════════════════════════════════╗
║     🎓 CertificateRegistry CLI - Kullanım Kılavuzu            ║
║     KTÜN Yazılım Mühendisliği - 221229024                      ║
╚════════════════════════════════════════════════════════════════╝

📌 KOMUTLAR:

  issue <ogrNo> <adSoyad> <title> <issuer> [expiresAt]
    Yeni sertifika verir.
    Örnek: node index.js issue 221229024 "Abdullah Zekeriya Barkuş" "Blockchain Sertifikası" "KTÜN"

  verify <certId> <ogrNo> <adSoyad> <salt>
    Sertifika doğrular.
    Örnek: node index.js verify 0x123... 221229024 "Abdullah Zekeriya Barkuş" abc123salt

  revoke <certId>
    Sertifika iptal eder.
    Örnek: node index.js revoke 0x123...

  get <certId>
    Sertifika bilgilerini getirir.
    Örnek: node index.js get 0x123...

  demo
    Tam demo akışını çalıştırır (issue → verify → revoke → verify).

  help
    Bu yardım mesajını gösterir.

📌 ORTAM DEĞİŞKENLERİ:

  RPC_URL          : Blockchain RPC adresi (varsayılan: http://localhost:8545)
  CONTRACT_ADDRESS : Kontrat adresi
  PRIVATE_KEY      : İşlem için kullanılacak özel anahtar (opsiyonel)

📌 ÖRNEKLER:

  # Demo çalıştır
  docker exec odev24-client-1 node index.js demo

  # Sertifika ver
  docker exec odev24-client-1 node index.js issue 221229024 "Abdullah Zekeriya Barkuş" "Blockchain" "KTÜN"

  # Sertifika doğrula
  docker exec odev24-client-1 node index.js verify <id> 221229024 "Abdullah Zekeriya Barkuş" <salt>
`);
}

// ==================== ANA PROGRAM ====================

async function main() {
    const args = process.argv.slice(2);
    const command = args[0];

    if (!command || command === "help") {
        showHelp();
        return;
    }

    try {
        switch (command) {
            case "issue":
                if (args.length < 5) {
                    console.error("❌ Kullanım: node index.js issue <ogrNo> <adSoyad> <title> <issuer> [expiresAt]");
                    process.exit(1);
                }
                await issueCertificate(args[1], args[2], args[3], args[4], parseInt(args[5]) || 0);
                break;

            case "verify":
                if (args.length < 5) {
                    console.error("❌ Kullanım: node index.js verify <certId> <ogrNo> <adSoyad> <salt>");
                    process.exit(1);
                }
                await verifyCertificate(args[1], args[2], args[3], args[4]);
                break;

            case "revoke":
                if (args.length < 2) {
                    console.error("❌ Kullanım: node index.js revoke <certId>");
                    process.exit(1);
                }
                await revokeCertificate(args[1]);
                break;

            case "get":
                if (args.length < 2) {
                    console.error("❌ Kullanım: node index.js get <certId>");
                    process.exit(1);
                }
                await getCertificate(args[1]);
                break;

            case "demo":
                await runDemo();
                break;

            default:
                console.error(`❌ Bilinmeyen komut: ${command}`);
                showHelp();
                process.exit(1);
        }
    } catch (error) {
        console.error("\n❌ İşlem başarısız:", error.message);
        process.exit(1);
    }
}

main().catch(console.error);
