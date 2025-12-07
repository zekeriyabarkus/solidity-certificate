# Sertifika Dogrulama Sistemi

Blockchain tabanli dijital sertifika yonetim sistemi.

**Ogrenci:** Abdullah Zekeriya Barkus - 221229024

---

## Hizli Baslangic

```bash
# 1. Baslat
docker-compose up -d

# 2. Deploy
docker exec odev24-hardhat-1 npx hardhat run scripts/deploy.js --network localhost

# 3. Test
docker exec odev24-hardhat-1 npx hardhat test

# 4. Demo
docker exec odev24-client-1 node index.js demo
```

---

## Komutlar

| Komut | Aciklama |
|-------|----------|
| `node index.js issue <no> <ad> <baslik> <kurum>` | Sertifika ver |
| `node index.js verify <id> <no> <ad> <salt>` | Dogrula |
| `node index.js revoke <id>` | Iptal et |
| `node index.js demo` | Demo calistir |

---

## Dosyalar

```
odev24/
├── docker-compose.yml
├── dapp/
│   ├── contracts/CertificateRegistry.sol
│   ├── scripts/deploy.js
│   └── test/CertificateRegistry.test.js
└── client/
    ├── index.js
    └── .env
```

---

## Notlar

- Kontrat deploy edildikten sonra `.env` dosyasi otomatik guncellenir
- Kisisel veriler zincire yazilmaz, sadece hash saklanir
- 18 birim testi mevcuttur

---

**KTUN Yazilim Muhendisligi - 2025**

