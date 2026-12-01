# TERRA-MIND AI (AGRO-OS GLOBAL) — O‘zbekiston Vazirligi uchun DXSh (PPP) Taklifi va Global SaaS Eksport Rejasi

---

## 1. O‘zbekiston Qishloq Xo‘jaligi Vazirligi uchun Davlat-Xususiy Sheriklik (DXSh / PPP) Konsepsiyasi

### 1.1. DXSh Modeli (Davlat budjetiga minimal yuklama, maksimal nazorat)
- **Davlat tomoni (Qishloq xo‘jaligi va Suv xo‘jaligi vazirliklari):**
  - Kadastr konturlari, SIU kanal jadvallari va Agrosubsidiya/Soliq API integratsiya ruxsatini taqdim etadi;
  - Respublika, viloyat va tuman darajasida **GovTech Command Dashboard** dan bepul (yoki minimal qo‘llab-quvvatlash tarifi bilan) foydalanadi.
- **Xususiy sherik (TERRA-MIND AI / AGRO-OS):**
  - Barcha AI yadro (NVIDIA Nemotron + Sentinel-2 + Virtual IoT + Ovozli AI), Web/Desktop/Mobile ilovalarni o‘z hisobidan ishlab chiqadi va texnik qo‘llab-quvvatlaydi;
  - Daromadni tijorat agro-klasterlari (Pro/Enterprise SaaS), tijorat banklari (Agro-Credit Score API), sug‘urta kompaniyalari (Parametric Insurance Trigger) va B2B eksport birjasi komissiyasidan (1.5%–2.5%) oladi.

### 1.2. Vazirlik va Davlat uchun O‘lchanadigan Iqtisodiy & Suv Samarasi (1 mln ga qamrovda)
| Ko‘rsatkich | Hozirgi Holat | AGRO-OS Joriy Etilgach | Yillik Milliy Samara |
| :--- | :--- | :--- | :--- |
| **Sug‘orish suvi isrofi** | Yuqori (SIU nizolari, qo‘lda taqsimot) | NDWI + FAO-56 adolatli navbat (**-18.5% – 22%**) | **~1.8 mlrd m³ suv tejaladi** |
| **Subsidiya maqsadsiz sarfi** | Dalaga komissiya bilan kech tekshiruv | **Satellite Proof-of-Work** avtomatik tasdiq | Budjet iqtisodi **$35–$50 mln/yil** |
| **Hosildorlik va YaIM** | O‘rtacha, sho‘rlanish/kasallik kech aniqlanadi | Virtual IoT + Pareto 5-Agent (**+12%–18%**) | **+$280–$380 mln/yil** qo‘shimcha mahsulot |
| **Soyadagi agro-aylanma** | Qo‘lda daftar, 1C/Didox past qamrov | **Ovozli O‘zbekcha AI → 1C/Soliq** | **+40%** qonuniy aylanma va soliq bazasi |
| **Meva-sabzavot eksporti** | Vositachilar, EU MRL rad javoblari | Cluster Export + Symbolic MRL + QR Pasport | **+$150–$250 mln/yil** valyuta tushumi |

---

## 2. Global Bozor Ekspansiyasi (SaaS Eksport Strategiyasi)

### 2.1. Maqsadli Davlatlar va Moslashtirilgan Qiymat Taklifi
| Mintaqa / Davlat | Asosiy Muammo | AGRO-OS Killer-Funksiyasi | Lokalizatsiya |
| :--- | :--- | :--- | :--- |
| **Qozog‘iston** | Ulkan g‘alla maydonlari, qurg‘oqchilik, kredit | Sentinel-2 + Parametric Drought Insurance + 1C | `RU` / `KZ` |
| **Tojikiston** | Tog‘li kichik xo‘jaliklar, suv limiti, eksport | Offline Mobile GPS + Group-Buy + Cluster Export | `TJ` / `RU` / `UZ` |
| **Ozarbayjon** | Paxta/bog‘dorchilik, sho‘rlanish, EU eksport | Virtual IoT Salinity (EC) + GlobalG.A.P. QR Passport | `AZ` / `RU` / `EN` |
| **Turkiya** | Issiqxona (Antalya), meva eksporti (EU MRL) | Greenhouse VPD/CO₂ + Deterministic MRL Guardrails | `TR` / `EN` |
| **BAA va Saudiya Arabistoni (GCC)** | Oziq-ovqat xavfsizligi, cho‘l iqlimi, Halal/Import | GovTech Food Security + Precision Drip + Halal Traceability | `AR (RTL)` / `EN` |

---

## 3. Global SaaS Narx Siyosati (Pricing Tiers)

| Tarif | Narxi | Maqsadli Mijoz | Asosiy Tarkib |
| :--- | :--- | :--- | :--- |
| **Starter** | **$29 / oy** | Kichik fermerlar (5–30 ga) | Ovozli AI, haftalik Sentinel-2, subsidiya avtopiloti, Group-Buy |
| **Pro Farm** | **$149 / oy** | O‘rta fermer, bog‘ va issiqxona (30–300 ga) | Virtual IoT 10m, 45-kunlik What-If, Pareto Kengashi, Chorva/Issiqxona |
| **Enterprise Cluster** | **$890 / oy** | Agro-klasterlar va eksportyorlar (300–25k ga) | Offline Desktop (Tauri/1C/GeoTIFF), QR Pasport, Carbon Credits, NVIDIA NIM |
| **Government / Bank** | **$150k–$1.5M / yil** | Vazirliklar, Banklar, Sug‘urta | Respublika 3D GIS, SIU Suv Limiti, Credit Score API, On-Premise TensorRT-LLM |

---

## 4. White-Label Arxitekturasi (Boshqa Davlatlar O‘z Brendi Ostida Ishlatishi)
Har bir davlat vazirligi yoki yirik bank (masalan, *KazAgro-OS*, *Saudi SmartFarm AI*, *TurkAgro Twin*) platformani **30 kun ichida o‘z brendi va suveren serverida** ishga tushira oladi:
1. **Multi-Tenant Theme & Locale Layer (`apps/web/src/lib/i18n.ts`):** Bir JSON konfiguratsiya orqali logotip, domen, valyuta (`UZS`, `KZT`, `TRY`, `AED`, `SAR`, `USD`) va til (`UZ`, `EN`, `RU`, `AR` RTL) almashadi.
2. **Pluggable Country Rules (`services/uzbekistan-govtech/` → `services/country-packs/<iso>/`):** Har bir davlatning subsidiya qoidalari, soliq/ERP (1C, SAP, ZATCA) va suv kvotasi qonunlari alohida modul sifatida ulanadi.
3. **Sovereign Deployment (Cloud yoki On-Premise GPU):** Ma'lumotlarni mamlakatdan tashqariga chiqarmaslik talabi bo‘lsa, `services/ai-core` + **NVIDIA NIM / TensorRT-LLM / Ollama** to‘liq davlat data-markazida (Docker/Kubernetes + DuckDB/PostgreSQL) ishlaydi.
