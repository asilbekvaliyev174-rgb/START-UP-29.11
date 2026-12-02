# RESEARCH BLUEPRINT — Xalqaro AgroTech Platformalar UX/UI va GIS Tahlili

## 1. 5 ta Xalqaro Yetakchi Platforma Tahlili

| Platforma | Onboarding (Ilk 10 soniya) | Xarita va GIS Boshqaruvi | Amaliy Kalkulyatorlar (ROI) | UI/UX Dizayn Tokenlari |
| :--- | :--- | :--- | :--- | :--- |
| **OneSoil** (`app.yield.onesoil.ai`) | Ro‘yxatdan o‘tishsiz/1-klikda darhol 80% xarita + 20% "Mening dalalarim" paneli. Bo‘sh holatda yashil `+ Dala qo‘shish` tugmasi. | Chapda `52px` ikonka relsi + `300px` dala ro‘yxati. Xarita ustida suzuvchi qatlam tanlagich, o‘ngda `3D / + / - / GPS` vertikal tugmalari. 3 ta VRA zonasi (A/B/C). | VRA o‘g‘it tejami (`-30%` yuqori zonada, `+20%` zaif zonada) va gektar boshiga `kg` & `$` tejami. | Oq/to‘q minimalizm, yashil `#22c55e` aksent, `Inter` + `tabular-nums`, nol marketing matni. |
| **EOSDA Crop Monitoring** | Dala konturini chizish yoki Shapefile yuklash → 5 soniyada Sentinel-2 indekslari. | `NDVI`, `NDWI`, `NDRE`, `MSAVI` qatlamlari + sanalar bo‘yicha tarixiy ob-havo va vegetatsiya grafigi. | Suv stressi va erta kasallik aniqlash orqali hosil yo‘qotishini kamaytirish. | To‘q ko‘k-kulrang glassmorphism, aniq rang shkalasi (qizil → sariq → yashil). |
| **xFarm Technologies** | Fermer xo‘jaligi bo‘yicha barcha dalalar va xarajatlar bitta sodda yon panelda. | Dala konturlari + agrotexnik operatsiyalar va sarf-xarajatlar qatlami. | Har bir gektar uchun suv, o‘g‘it, dizel va umumiy sof foyda hisobi. | Yengil kartochkalar, tez o‘qiladigan KPI raqamlari. |
| **CropX & Hydrosat** | Tuproq namligi va bug‘lanish ($ET_0/ET_c$) xaritasi birinchi ekranda. | Namlik zonasi + termik suv stressi + rel’yef bo‘ylab suv oqimi va oqova (runoff) ogohlantirishi. | Sug‘orish jadvali ($\text{m}^3/\text{ga}$) va ortiqcha suv/elektr isrofini hisoblash. | Moviy/ko‘k gidrologik aksent (`#0ea5e9`), ogohlantirish qizil pinlari. |
| **Climate FieldView (Bayer)** | Dala chegarasiga mos traktor/kombayn harakat chiziqlari va hosil xaritasi. | Parallel `AB-Lines` marshrutlari, burilishlar sonini kamaytirish va hosildorlik issiqlik xaritasi. | Yoqilg‘i (dizel `L`) va ish vaqti (soat) tejami kalkulyatori. | Yuqori kontrastli dala ko‘rinishi (quyoshda o‘qiladigan ranglar). |

---

## 2. Loyihamizga (`START-UP-29.11`) 1:1 Joriy Qilinadigan ENG KUCHLI 12 TA FUNKSIYA

1. **80/20 OneSoil Interaktiv Agro-GIS Ishchi Maydoni (`/` asosiy sahifa):** Ro‘yxatdan o‘tishsiz, nol marketing matnisiz darhol ochiladigan to‘liq ekran xarita + `52px` ikonka relsi + `320px` analitika paneli.
2. **Pre-loaded Farg‘ona Vodiysi Demo Dalasi (`71.027918, 40.516782`):** Sayt ochilishi bilan real dala konturi, sun’iy yo‘ldosh tahlili, suv oqimi va ROI tayyor holda chiqadi.
3. **Turf.js + MapLibre GL JS Jonli Kontur Chizish & GeoJSON/Shapefile Yuklash:** Xaritada nuqtalar qo‘yib dala chizish, aniq gektar (`ha`) va perimetr (`m`) ni real vaqtda hisoblash.
4. **0.3m Ultra-HD Zoom (`Z17–Z20`) + 2.5m Super-Resolution Silliq Heatmap:** Yaqinlashtirilganda piksel xiralashmaydigan sub-piksel `NDVI`, `NDRE`, `NDWI` issiqlik qatlamlari.
5. **OneSoil Vertikal Xarita Boshqaruvi:** O‘ng tomonda suzuvchi `O‘lchash`, `3D Rel’yef`, `+ / - Zoom` va `GPS Markaz` tugmalari + yuqorida suzuvchi qatlam va qidiruv panellari.
6. **Copernicus 30m DEM Jonli Suv Oqimi (D8 Hydrology Streamlines):** Animatsiyali oqim chiziqlari orqali sug‘orish suvi qaysi tomondan kirib qayerga oqayotganini (Runoff) ko‘rsatish.
7. **Suv Isrofi va To‘planish Ogohlantirish Markerlar (Red Pins):** *"Suv to‘planish xavfi / Ariqni to‘sish tavsiya etiladi"* qizil interaktiv pinlari va OSM kanallar qatlami.
8. **3-Zonali VRA Differensial O‘g‘itlash (OneSoil A/B/C):**
   - **Zona A (Yuqori hosildor):** `-30%` o‘g‘it tejash
   - **Zona B (O‘rtacha):** `0%` standart me’yor
   - **Zona C (Zaif):** `+20%` kuchaytirish
9. **Optimal Traktor AB-Lines Marshruti (Fuel Optimization):** Poligonning eng uzun tomoni bo‘ylab minimal burilishli parallel harakat chiziqlarini xaritada chizish va dizel tejamini hisoblash.
10. **Jonli Iqtisodiy Tejam Kalkulyatori (Live ROI Engine — So‘m & USD):** Tejalgan suv (`m³`), o‘g‘it (`kg`), dizel (`L`) va jami sof foyda (`so‘m` & `$`) har bir dala chizilganda yoki ekin almashtirilganda soniyada yangilanadi.
11. **1-Klik Eksport (`PDF Agronom Xulosasi` + `GeoJSON` + `ISOXML TASKDATA.XML`):** Fermer va traktor bort kompyuteri uchun tayyor hujjatlar.
12. **Smart Physics-Based Fallback + Real Backend `/api/analyze-field`:** Open-Meteo (`soil_moisture_0_to_7cm`, `et0_fao_evapotranspiration`) + Copernicus DEM + Sentinel-2 STAC doimiy uzluksiz ishlash kafolati.
