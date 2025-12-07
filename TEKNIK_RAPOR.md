# Blockchain Tabanli Sertifika Dogrulama Sistemi
## Teknik Dokumantasyon

**Ogrenci:** Abdullah Zekeriya Barkus (221229024)  
**Ders:** Dijital Donusume Giris - Konya Teknik Universitesi  
**Tarih:** Aralik 2025

---

## 1. Proje Ozeti

Bu calismada, Docker ortaminda calisan bir blockchain agi uzerinde dijital sertifikalarin yonetimi icin bir sistem gelistirilmistir. Sistem, sertifika olusturma, dogrulama ve iptal islemlerini desteklemektedir.

**Temel Bilesenler:**
- Ganache: Yerel Ethereum blockchain
- Hardhat: Akilli kontrat gelistirme araci
- CLI Istemci: Kullanici arayuzu

---

## 2. Sistem Yapisi

### 2.1 Docker Konteynerleri

Sistem uc ana konteynerden olusmaktadir:

| Konteyner | Gorevi |
|-----------|--------|
| ganache | Blockchain agi (Port 8545) |
| hardhat | Kontrat derleme ve test |
| client | Sertifika islemleri |

### 2.2 Akilli Kontrat

`CertificateRegistry.sol` kontratiyla asagidaki islemler yapilabilir:

- **issue()**: Yeni sertifika olusturur
- **verify()**: Sertifika gecerliligi sorgular
- **revoke()**: Sertifika iptal eder

---

## 3. Veri Guvenligi

### 3.1 KVKK Uyumu

Blockchain uzerinde kisisel veri saklanmaz. Bunun yerine:

```
holderHash = keccak256(ogrenciNo + adSoyad + salt)
```

Bu hash degeri zincire yazilir, gercek bilgiler saklanmaz.

### 3.2 Salt Mekanizmasi

Her sertifika icin rastgele bir salt degeri uretilir. Bu deger olmadan hash tersine cevrilemez.

---

## 4. Test Sonuclari

Projede 18 adet birim testi bulunmaktadir:

- Deployment testleri (2 adet)
- Sertifika verme testleri (7 adet)
- Dogrulama testleri (4 adet)
- Iptal testleri (4 adet)
- Sure dolumu testleri (2 adet)

**Sonuc:** Tum testler basariyla gecmistir.

---

## 5. Kurulum Adimlari

```bash
# Konteynerleri baslat
docker-compose up -d

# Kontrati deploy et
docker exec odev24-hardhat-1 npx hardhat run scripts/deploy.js --network localhost

# Testleri calistir
docker exec odev24-hardhat-1 npx hardhat test

# Demo calistir
docker exec odev24-client-1 node index.js demo
```

---

## 6. Demo Senaryosu

Demo komutu asagidaki adimlari gerceklestirir:

1. Ornek bir sertifika olusturulur
2. Sertifika basariyla dogrulanir
3. Yanlis bilgiyle dogrulama denenir (basarisiz)
4. Sertifika iptal edilir
5. Iptal edilmis sertifika tekrar sorgulanir

---

## 7. Dosya Yapisi

```
odev24/
├── docker-compose.yml
├── dapp/
│   ├── contracts/CertificateRegistry.sol
│   ├── scripts/deploy.js
│   ├── test/CertificateRegistry.test.js
│   └── hardhat.config.js
└── client/
    ├── index.js
    ├── .env
    └── abi/CertificateRegistry.json
```

---

## 8. Ekran Goruntuleri

Asagidaki 3 ekran goruntusu rapora eklenmelidir:

| # | Aciklama | Komut |
|---|----------|-------|
| 1 | Calisir durumdaki konteynerler | `docker ps` |
| 2 | Test sonuclari | `docker exec odev24-hardhat-1 npx hardhat test` |
| 3 | Demo ciktisi | `docker exec odev24-client-1 node index.js demo` |

---

## 9. Sonuc

Proje basariyla tamamlanmistir. Blockchain tabanli sertifika dogrulama sistemi, KVKK uyumlu bir sekilde calismaktadir. Hash ve salt mekanizmalari sayesinde kisisel veriler korunmaktadir.

---

**Abdullah Zekeriya Barkus - 221229024**  
**Konya Teknik Universitesi - Yazilim Muhendisligi**
