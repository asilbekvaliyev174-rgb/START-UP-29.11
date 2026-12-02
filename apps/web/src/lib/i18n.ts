export type Locale = "uz" | "en" | "ru" | "ar";

export const LOCALE_LABELS: Record<Locale, string> = {
  uz: "O‘Z",
  en: "EN",
  ru: "RU",
  ar: "AR",
};

export interface Dictionary {
  dir: "ltr" | "rtl";
  brandTag: string;
  nav: { home: string; dashboard: string; map: string; aiChat: string };
  hero: {
    badge: string;
    title: string;
    subtitle: string;
    ctaPrimary: string;
    ctaSecondary: string;
  };
  pricingTitle: string;
  roles: {
    govtech: string;
    farm: string;
    livestock: string;
    fintech: string;
  };
  map: {
    title: string;
    drawHint: string;
    clearBtn: string;
    analyzeBtn: string;
  };
  chat: {
    title: string;
    placeholder: string;
    sendBtn: string;
    reportBtn: string;
  };
}

export const DICTIONARIES: Record<Locale, Dictionary> = {
  uz: {
    dir: "ltr",
    brandTag: "Geo-Moliyaviy Raqamli Egizak",
    nav: {
      home: "Bosh sahifa",
      dashboard: "Boshqaruv Paneli",
      map: "GIS Xarita",
      aiChat: "AI Agronom & Moliya",
    },
    hero: {
      badge: "NVIDIA NIM + ESA Sentinel-2 + GovTech",
      title: "Qishloq xo‘jaligi uchun dunyodagi ilk Geo-Moliyaviy Physical AI Operatsion Tizimi",
      subtitle:
        "Sun'iy yo‘ldosh (NDVI/NDWI/NDRE/MSAVI), NVIDIA NIM (VLM, Earth2Studio, cuOpt, NeMo Retriever), Bank skoringi va Vazirlik ekotizimini yagona platformada birlashtiramiz.",
      ctaPrimary: "4-Rolli Panelni Ochish",
      ctaSecondary: "Interaktiv GIS Xarita",
    },
    pricingTitle: "Global SaaS va Davlat (GovTech) Tariflari",
    roles: {
      govtech: "1. Vazirlik (GovTech)",
      farm: "2. Fermer & Klaster ERP",
      livestock: "3. Chorva & Issiqxona",
      fintech: "4. Bank, Sug‘urta & Eksport",
    },
    map: {
      title: "Interaktiv Sun'iy Yo‘ldosh GIS Xaritasi",
      drawHint: "Xarita ustiga bosib dala konturini chizing va sun'iy yo‘ldosh qatlamini tanlang",
      clearBtn: "Konturni tozalash",
      analyzeBtn: "Sentinel-2 + AI Tahlil",
    },
    chat: {
      title: "AI Agronom va Moliya Tahlilchisi (NVIDIA Nemotron)",
      placeholder: "Savolingizni yozing (masalan: 50 ga g‘allada suvni 15% tejasam foyda qancha?)...",
      sendBtn: "Yuborish",
      reportBtn: "5-Agentlik Hisobot Yaratish",
    },
  },
  en: {
    dir: "ltr",
    brandTag: "Geo-Financial Digital Twin",
    nav: {
      home: "Home",
      dashboard: "Dashboard",
      map: "GIS Map",
      aiChat: "AI Agronomist & CFO",
    },
    hero: {
      badge: "NVIDIA NIM + ESA Sentinel-2 + GovTech",
      title: "The World’s First Geo-Financial Physical AI Operating System for Agriculture",
      subtitle:
        "Unifying live satellite telemetry (NDVI/NDWI/NDRE/MSAVI), NVIDIA NIM (VLM, Earth2Studio, cuOpt, NeMo Retriever), Bank Scoring & Ministry GovTech.",
      ctaPrimary: "Open 4-Role Command Center",
      ctaSecondary: "Interactive GIS Map",
    },
    pricingTitle: "Global SaaS & Government Pricing Tiers",
    roles: {
      govtech: "1. Ministry (GovTech)",
      farm: "2. Farm & Cluster ERP",
      livestock: "3. Livestock & Greenhouse",
      fintech: "4. Bank, Insurance & Export",
    },
    map: {
      title: "Interactive Satellite GIS Workbench",
      drawHint: "Click points on the map to draw a field boundary and toggle satellite layers",
      clearBtn: "Clear Polygon",
      analyzeBtn: "Run Live Sentinel-2 AI",
    },
    chat: {
      title: "Live AI Agronomist & Financial Analyst (NVIDIA Nemotron)",
      placeholder: "Ask anything (e.g., What is the 45-day ROI of 15% deficit irrigation on 50 ha?)...",
      sendBtn: "Send",
      reportBtn: "Generate 5-Agent Report",
    },
  },
  ru: {
    dir: "ltr",
    brandTag: "Гео-Финансовый Цифровой Двойник",
    nav: {
      home: "Главная",
      dashboard: "Панель управления",
      map: "ГИС Карта",
      aiChat: "ИИ Агроном и Финансы",
    },
    hero: {
      badge: "NVIDIA Nemotron + ESA Sentinel-2 + GovTech",
      title: "Первая в мире Гео-Финансовая Physical AI платформа для сельского хозяйства",
      subtitle:
        "Объединяем спутниковый мониторинг (NDVI/NDWI), виртуальный IoT без датчиков, совет агентов Парето, 1С бухгалтерию, банковский скоринг и экспорт.",
      ctaPrimary: "Открыть 4-ролевую панель",
      ctaSecondary: "Интерактивная ГИС карта",
    },
    pricingTitle: "Глобальные тарифы SaaS и GovTech",
    roles: {
      govtech: "1. Министерство (GovTech)",
      farm: "2. Фермер и Кластер ERP",
      livestock: "3. Животноводство и Теплицы",
      fintech: "4. Банк, Страхование и Экспорт",
    },
    map: {
      title: "Интерактивная спутниковая ГИС карта",
      drawHint: "Кликайте по карте для рисования контура поля и переключения слоев",
      clearBtn: "Очистить контур",
      analyzeBtn: "Запустить Sentinel-2 ИИ",
    },
    chat: {
      title: "ИИ Агроном и Финансовый аналитик (NVIDIA Nemotron)",
      placeholder: "Задайте вопрос по агрономии, 1С экономике или экспорту...",
      sendBtn: "Отправить",
      reportBtn: "Создать отчет 5 агентов",
    },
  },
  ar: {
    dir: "rtl",
    brandTag: "التوأم الرقمي الجغرافي والمالي",
    nav: {
      home: "الرئيسية",
      dashboard: "لوحة التحكم",
      map: "خريطة GIS",
      aiChat: "المستشار الزراعي والمالي",
    },
    hero: {
      badge: "NVIDIA Nemotron + ESA Sentinel-2 + GovTech",
      title: "أول نظام تشغيل ذكاء اصطناعي جغرافي ومالي للزراعة العالمية",
      subtitle:
        "دمج صور الأقمار الصناعية (NDVI/NDWI) وأجهزة الاستشعار الافتراضية ومجلس الوكلاء المستقلين والتمويل الزراعي والتصدير العالمي في منصة واحدة.",
      ctaPrimary: "فتح لوحة التحكم (4 أدوار)",
      ctaSecondary: "خريطة GIS التفاعلية",
    },
    pricingTitle: "باقات SaaS العالمية والقطاع الحكومي",
    roles: {
      govtech: "1. الوزارة (GovTech)",
      farm: "2. المزرعة والتجمعات ERP",
      livestock: "3. الثروة الحيوانية والبيوت المحمية",
      fintech: "4. البنوك والتأمين والتصدير",
    },
    map: {
      title: "خريطة الأقمار الصناعية التفاعلية GIS",
      drawHint: "انقر على الخريطة لرسم حدود الحقل وتبديل طبقات الأقمار الصناعية",
      clearBtn: "مسح الحدود",
      analyzeBtn: "تحليل Sentinel-2 بالذكاء الاصطناعي",
    },
    chat: {
      title: "المستشار الزراعي والمالي المباشر (NVIDIA Nemotron)",
      placeholder: "اكتب سؤالك حول الري أو التكلفة أو معايير التصدير...",
      sendBtn: "إرسال",
      reportBtn: "توليد تقرير 5 وكلاء",
    },
  },
};
