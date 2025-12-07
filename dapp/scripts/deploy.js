/**
 * CertificateRegistry Deployment Script
 * @author Abdullah Zekeriya Barkuş - 221229024 (KTÜN Yazılım Mühendisliği)
 * @description Akıllı kontratı yerel Ganache blockchain'e dağıtır
 */

const hre = require("hardhat");
const fs = require("fs");
const path = require("path");

async function main() {
    console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
    console.log("🚀 CertificateRegistry Deployment Başlatılıyor...");
    console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");

    // Deployer hesabını al
    const [deployer] = await hre.ethers.getSigners();
    console.log("\n📋 Deployer Bilgileri:");
    console.log(`   Adres: ${deployer.address}`);
    
    const balance = await hre.ethers.provider.getBalance(deployer.address);
    console.log(`   Bakiye: ${hre.ethers.formatEther(balance)} ETH`);

    // Network bilgisi
    const network = await hre.ethers.provider.getNetwork();
    console.log(`\n🌐 Network: ${network.name} (Chain ID: ${network.chainId})`);

    // Kontratı derle ve dağıt
    console.log("\n⏳ Kontrat derleniyor ve dağıtılıyor...");
    const CertificateRegistry = await hre.ethers.getContractFactory("CertificateRegistry");
    const registry = await CertificateRegistry.deploy();
    
    await registry.waitForDeployment();
    const contractAddress = await registry.getAddress();

    console.log("\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
    console.log("✅ CertificateRegistry başarıyla dağıtıldı!");
    console.log(`📍 Kontrat Adresi: ${contractAddress}`);
    console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");

    // deployment.json dosyasını güncelle
    const deploymentInfo = {
        contractAddress: contractAddress,
        deployerAddress: deployer.address,
        network: network.name === "unknown" ? "localhost" : network.name,
        chainId: network.chainId.toString(),
        deployedAt: new Date().toISOString()
    };

    const deploymentPath = path.join(__dirname, "..", "deployment.json");
    fs.writeFileSync(deploymentPath, JSON.stringify(deploymentInfo, null, 2));
    console.log(`\n💾 Deployment bilgileri kaydedildi: deployment.json`);

    console.log("\n🎉 Deployment tamamlandı!");
    console.log("\n📌 ÖNEMLİ: client/.env dosyasına bu adresi yazın:");
    console.log(`   CONTRACT_ADDRESS=${contractAddress}`);
    console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n");

    return contractAddress;
}

main()
    .then((address) => {
        process.exit(0);
    })
    .catch((error) => {
        console.error("❌ Deployment hatası:", error);
        process.exit(1);
    });
