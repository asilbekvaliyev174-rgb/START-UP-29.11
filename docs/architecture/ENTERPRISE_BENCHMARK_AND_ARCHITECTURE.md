# TERRA-MIND AI (AGRO-OS) — 1-BOSQICH: Xalqaro AgroTech Benchmark va Fundamental Arxitektura

## 1. Xalqaro Startaplar Auditi (7 ta Global Yetakchi → 1:1 Muammo-Yechim)

| # | Xalqaro Kompaniya | Hal Qilgan Global Muammo | Daromad Keltiruvchi Asosiy Texnologiya | Bizning Platformadagi 1:1 Modul va NVIDIA NIM Yadrosi |
| :-: | :--- | :--- | :--- | :--- |
| **1** | **Climate FieldView (Bayer)** | Dala bo‘yicha hosil va resurs sarfidagi ko‘rlik, noto‘g‘ri o‘g‘it/urug‘ me’yori | Kadastr/GeoJSON dala konturlari, Sentinel-2 ko‘p spektrli xaritalar (NDVI/NDWI/NDRE/MSAVI), o‘zgaruvchan me’yorli xaritalar (VRA) | **2-Bosqich:** Real `MapLibre GL JS` + Element84 Sentinel-2 STAC 4-indeksli geo-analitika va 3 yillik solishtirish |
| **2** | **Taranis** | Kasallik va zararkunandalarni kech aniqlash (20–40% hosil yo‘qotish) | Sub-millimetr barg darajasidagi AI kompyuter ko‘rishi, kasallik tarqalish xaritasi, aniq pestitsid dozasi | **3-Bosqich:** **NVIDIA Nemotron-3.5-Super-VL** fitopatologiya diagnostikasi + Stockholm/EU MRL & PHI xavfsiz davolash protokoli |
| **3** | **CropX** | Sug‘orishda 40–50% suv isrofi, tuproq sho‘rlanishi (EC) va sovuq urish zarari | Tuproq namligi + evapotranspiratsiya ($ET_c = K_c \cdot ET_0$) asosida avtomatik sug‘orish jadvali ($\text{m}^3/\text{ga}$) | **4-Bosqich:** **NVIDIA Earth2Studio** + **FAO-56 Penman-Monteith** gidrologiya, sho‘rlanish va sovuq urish/garmsel simulyatori |
| **4** | **Indigo Ag** | Hosildorlik noaniqligi, ilmiy agronomiк bilim yetishmasligi, uglerod daromadidan mahrumlik | Sun’iy yo‘ldosh + ob-havo asosida hosil prognozi, ilmiy RAG agronom, Verra VM0042 uglerod kreditlari (MRV) | **5-Bosqich:** **NVIDIA NeMo Retriever & NeMo Parse** (O‘zbekiston QXV + FAO standartlari RAG) + sentner/ga hosil prognozi |
| **5** | **Gamaya** | Ekin turlarini noto‘g‘ri deklaratsiya qilish (*"pripiska"*), giperspektral stress | Spektral imzo (Spectral Signature) klassifikatsiyasi, ekin turlari auditi va erta stress radari | **2- va 7-Bosqich:** Kosmik ekin auditi (hisobot vs Sentinel-2 haqiqati) va anomaliya klasterlash |
| **6** | **John Deere Operations Center** | Kombayn/traktorlarning samarasiz marshruti, yoqilg‘i o‘g‘irligi (15–30%) | Texnika telemetriyasi, marshrutizatsiya, ISOXML (`TASKDATA.XML`) VRA topshiriq kartalari | **6-Bosqich:** **NVIDIA cuOpt** VRP texnika marshrutizatsiyasi + yoqilg‘i/o‘g‘it nazorati + ISO 11783-10 eksport |
| **7** | **Satellogic** | Viloyat/respublika miqyosida yuqori aniqlikdagi tezkor kosmik monitoring narxining qimmatligi | Yuqori chastotali (revisit) ko‘p spektrli kosmik kuzatuv, milliy qishloq xo‘jaligi kadastri va ofat baholash | **2- va 7-Bosqich:** Sentinel-2 L2A + Landsat + yuqori aniqlikdagi COG piksel quvuri (B2G milliy monitoring va B2F sug‘urta zarari) |

---

## 2. Mijozlar va Monetizatsiya Strategiyasi (B2G, B2B, B2F)

| Segment | Asosiy Xaridorlar (O‘zbekiston) | Nima Uchun Sotib Oladi (Aniq Iqtisodiy Samara) | Narxlash & Shartnoma Hajmi |
| :--- | :--- | :--- | :--- |
| **B2G (Davlat)** | Qishloq xo‘jaligi vazirligi, Suv xo‘jaligi vazirligi, Iqtisodiyot va Moliya vazirligi, Viloyat hokimiyatlari | 90% suv iste’molini nazorat qilish (**+15–22% suv tejalishi**), *"pripiska"* ni 0% ga tushirish, subsidiya sizib ketishini **-40–60%** kamaytirish, 60 kunlik oziq-ovqat narx radari | Viloyat piloti: **\$150K–\$350K**; Milliy litsenziya: **\$800K–\$1.5M/yil** (WB / ADB / FAO grantlari bilan mos) |
| **B2B (Klasterlar)** | 280+ paxta/g‘alla/meva-sabzavot klasteri, 5,000+ ga issiqxonalar, 100,000+ ga intensiv bog‘lar | Suv/elektr **-20%**, o‘g‘it **-15%**, yoqilg‘i **-18%**, kasallik/sovuq urish zararini **-30%** kamaytirish. 5,000 ga klasterda yillik sof foyda: **\$350K–\$750K** | **\$8–\$15/ga/yil** yoki **\$1,500–\$4,000/oy** (O‘zini qoplash: **3–5 oy**) |
| **B2F (Bank & Sug‘urta)** | Agrobank, Xalq Banki, Ipoteka Bank, O‘zagrosug‘urta | 3 yillik kosmik NDVI + suv skoringi orqali muammoli kreditlarni (NPL) **-25–35%** kamaytirish; qurg‘oqchilik/sovuq zararini joyiga bormasdan avtomatik baholash (**-70% audit xarajati**) | **\$5–\$25 / kredit yoki polis**; bank API litsenziyasi **\$100K–\$300K/yil** |

---

## 3. Enterprise Mikroservislar va NVIDIA NIM Integratsiya Arxitekturasi

```mermaid
flowchart TB
    subgraph Clients["Mijoz Qatlami (Web / Mobile / Desktop)"]
        WEB["Next.js 15 + MapLibre GL JS (B2G / B2B / B2F)"]
        MOB["Expo Mobile (Offline Field Scouting)"]
        DESK["Tauri Desktop (Drone GeoTIFF & Local DuckDB)"]
    end

    subgraph GW["Unified API Gateway (FastAPI • Port 8080 • GZip + TTL Cache + RBAC)"]
        API["REST /api/v1/* & WebSocket /ws/telemetry"]
    end

    subgraph Services["6 ta Fundamental Mikroservis"]
        S1["1. Satellite Geo-Engine<br/>(Sentinel-2 STAC • NDVI/NDWI/NDRE/MSAVI)"]
        S2["2. Fitopatologiya VLM<br/>(Taranis 1:1 • PHI/MRL Guardrail)"]
        S3["3. Gidrologiya & Iqlim<br/>(FAO-56 ETc • Earth2Studio • EC)"]
        S4["4. Hosil & RAG Agronom<br/>(NeMo Retriever • NeMo Parse • Verra MRV)"]
        S5["5. Agro-Logistika & VRA<br/>(NVIDIA cuOpt VRP • ISOXML)"]
        S6["6. B2G & B2F Analitika<br/>(Proof-of-Subsidy • Bank Credit Score)"]
    end

    subgraph NIM["NVIDIA NIM Orchestration Hub (services/ai-core/nvidia_nim_hub.py)"]
        N1["Nemotron-3-Ultra / 3.5-Lightning"]
        N2["Nemotron-3.5-Super-VL (Vision)"]
        N3["NeMo Retriever + NeMo Parse"]
        N4["Earth2Studio Climate Interface"]
        N5["cuOpt VRP Solver + 2-opt Exact"]
    end

    Clients --> GW
    GW --> Services
    Services --> NIM
```
