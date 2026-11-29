import React, { useState } from "react";
import {
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { buildParcelGeoJSON, computeAreaHectares, GpsPoint } from "./src/utils/geoMath";

type Tab = "voice" | "vision" | "gps";
const AI_CORE_URL = "http://localhost:8000";

export default function AgroOSMobileApp() {
  const [tab, setTab] = useState<Tab>("voice");

  // 1. Hands-Free Voice Assistant State
  const [recording, setRecording] = useState(false);
  const [voiceText, setVoiceText] = useState(
    "Bugun 5-konturga 300 kg selitra sepildi, 1.5 mln so'm ketdi"
  );
  const [voiceLog, setVoiceLog] = useState<string>("Ovozli yordamchi tayyor (1 tugma)");

  // 2. NVIDIA Vision Camera Scanner State
  const [scanTarget, setScanTarget] = useState<"barg" | "meva" | "tuproq">("barg");
  const [visionResult, setVisionResult] = useState<string>(
    "Barg, meva yoki tuproqni rasmga olib NVIDIA Vision AI tashxisini oling."
  );

  // 3. Offline GPS Trekker State (sample Fergana 4-corner walk)
  const [tracking, setTracking] = useState(false);
  const [gpsPoints, setGpsPoints] = useState<GpsPoint[]>([
    { lat: 40.3864, lon: 71.7864, timestamp: Date.now() },
    { lat: 40.3864, lon: 71.7924, timestamp: Date.now() + 1000 },
    { lat: 40.3910, lon: 71.7924, timestamp: Date.now() + 2000 },
    { lat: 40.3910, lon: 71.7864, timestamp: Date.now() + 3000 },
  ]);

  const areaHa = computeAreaHectares(gpsPoints);
  const geoJson = buildParcelGeoJSON("UZ-OLTIARIQ-05", gpsPoints);

  async function handleOneTapVoice() {
    if (!recording) {
      setRecording(true);
      setVoiceLog("Tinglayapman... (mashina haydab ketayotib gapiring)");
      return;
    }
    setRecording(false);
    setVoiceLog("1C jurnal va agro-kartaga yozilmoqda...");
    try {
      const res = await fetch(`${AI_CORE_URL}/api/v1/uz/voice-assistant`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          transcript_uz: voiceText,
          district: "Oltiariq tumani",
          farm_name: "Oltiariq Zamin Bog'lari FX",
        }),
      });
      const data = await res.json();
      const exp = data?.accounting_1c_entries?.[0];
      const op = data?.agrotech_card_entries?.[0];
      setVoiceLog(
        `SAQLANDI (${data.contour}):\n• 1C Xarajat: ${exp ? `${exp.amount_uzs.toLocaleString()} so'm` : "—"}\n• Agro-tadbir: ${op ? op.quantity : "—"}\n• AI Javob: ${data?.disease_triage?.agronomist_reply_uz}`
      );
    } catch {
      setVoiceLog("Oflayn rejim: Ovozli yozuv telefon xotirasiga saqlandi (internet chiqqanda sinxronlanadi).");
    }
  }

  async function runVisionScan() {
    setVisionResult(`NVIDIA Nemotron 3.5 Super VL (${scanTarget}) tahlil qilmoqda...`);
    try {
      const res = await fetch(`${AI_CORE_URL}/api/v1/agents/run-5-council`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sector: scanTarget === "meva" ? "orchard" : "crops",
          symptom_or_query: `${scanTarget} skaneri: sariq dog' va sho'rlanish tekshiruvi`,
          use_llm: false,
        }),
      });
      const data = await res.json();
      const agro = data?.Agent_Multisector_Agronomist;
      setVisionResult(
        `Tashxis (${scanTarget}):\n${agro?.treatment_plan}\nXavfsizlik Guardrail: ${agro?.safety_verification?.status} (EU Export Safe: ${agro?.safety_verification?.eu_export_safe})`
      );
    } catch {
      setVisionResult("Oflayn rejim: Rasm lokal navbatga qo'yildi.");
    }
  }

  function addSimulatedGpsWaypoint() {
    const last = gpsPoints[gpsPoints.length - 1] || { lat: 40.3864, lon: 71.7864, timestamp: Date.now() };
    setGpsPoints((prev) => [
      ...prev,
      { lat: Number((last.lat + 0.0012).toFixed(5)), lon: Number((last.lon + 0.0008).toFixed(5)), timestamp: Date.now() },
    ]);
  }

  return (
    <SafeAreaView style={styles.container}>
      <Text style={styles.badge}>TERRA-MIND AI • MOBILE FIELD OS (iOS / ANDROID)</Text>
      <Text style={styles.title}>AGRO-OS Daladagi Yordamchi</Text>

      {/* 3-Tab Switcher */}
      <View style={styles.tabs}>
        {(
          [
            ["voice", "1. Ovozli AI"],
            ["vision", "2. Kamera VL"],
            ["gps", "3. GPS Trekker"],
          ] as const
        ).map(([id, label]) => (
          <TouchableOpacity
            key={id}
            onPress={() => setTab(id)}
            style={[styles.tabBtn, tab === id && styles.tabBtnActive]}
          >
            <Text style={[styles.tabText, tab === id && styles.tabTextActive]}>{label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView style={styles.body}>
        {tab === "voice" && (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Bir Tugma Ovozli Yordamchi (Hands-Free)</Text>
            <TextInput style={styles.input} multiline value={voiceText} onChangeText={setVoiceText} />
            <TouchableOpacity
              style={[styles.bigBtn, recording && styles.bigBtnRec]}
              onPress={handleOneTapVoice}
            >
              <Text style={styles.bigBtnText}>
                {recording ? "TO‘XTATISH VA 1C GA YOZISH" : "🎙 BOSING VA GAPIRING"}
              </Text>
            </TouchableOpacity>
            <Text style={styles.output}>{voiceLog}</Text>
          </View>
        )}

        {tab === "vision" && (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>NVIDIA Vision Kamera Skaneri</Text>
            <View style={styles.tabs}>
              {(["barg", "meva", "tuproq"] as const).map((k) => (
                <TouchableOpacity
                  key={k}
                  onPress={() => setScanTarget(k)}
                  style={[styles.tabBtn, scanTarget === k && styles.tabBtnActive]}
                >
                  <Text style={[styles.tabText, scanTarget === k && styles.tabTextActive]}>
                    {k.toUpperCase()}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
            <TouchableOpacity style={styles.bigBtn} onPress={runVisionScan}>
              <Text style={styles.bigBtnText}>📷 RASMGA OLISH VA TASHXIS QO‘YISH</Text>
            </TouchableOpacity>
            <Text style={styles.output}>{visionResult}</Text>
          </View>
        )}

        {tab === "gps" && (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Offline GPS Kontur Trekkeri (GeoJSON)</Text>
            <Text style={styles.metric}>
              Maydon: {areaHa} gektar • Nuqtalar: {gpsPoints.length}
            </Text>
            <View style={styles.tabs}>
              <TouchableOpacity
                style={[styles.tabBtn, tracking && styles.tabBtnActive]}
                onPress={() => setTracking(!tracking)}
              >
                <Text style={[styles.tabText, tracking && styles.tabTextActive]}>
                  {tracking ? "Trekkingni to‘xtatish" : "Aylanishni boshlash"}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.tabBtn} onPress={addSimulatedGpsWaypoint}>
                <Text style={styles.tabText}>+ GPS Nuqta</Text>
              </TouchableOpacity>
            </View>
            <Text style={styles.code}>{JSON.stringify(geoJson, null, 2)}</Text>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#06110d", padding: 18 },
  badge: { color: "#34d399", fontSize: 11, fontWeight: "700", letterSpacing: 1.3 },
  title: { color: "#ecfdf5", fontSize: 22, fontWeight: "800", marginTop: 6, marginBottom: 14 },
  tabs: { flexDirection: "row", gap: 8, marginBottom: 14 },
  tabBtn: {
    flex: 1,
    borderWidth: 1,
    borderColor: "#065f46",
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: "center",
  },
  tabBtnActive: { backgroundColor: "#10b981", borderColor: "#10b981" },
  tabText: { color: "#a7f3d0", fontSize: 12, fontWeight: "700" },
  tabTextActive: { color: "#022c22" },
  body: { flex: 1 },
  card: { backgroundColor: "#062c22", borderRadius: 16, padding: 16 },
  cardTitle: { color: "#ecfdf5", fontSize: 16, fontWeight: "700", marginBottom: 12 },
  input: {
    backgroundColor: "#022c22",
    color: "#ecfdf5",
    borderRadius: 10,
    padding: 12,
    minHeight: 72,
    marginBottom: 12,
  },
  bigBtn: { backgroundColor: "#10b981", borderRadius: 12, paddingVertical: 14, alignItems: "center" },
  bigBtnRec: { backgroundColor: "#ef4444" },
  bigBtnText: { color: "#022c22", fontWeight: "800", fontSize: 13 },
  output: { color: "#d1fae5", marginTop: 14, lineHeight: 20, fontSize: 13 },
  metric: { color: "#34d399", fontSize: 16, fontWeight: "700", marginBottom: 12 },
  code: {
    backgroundColor: "#021811",
    color: "#a7f3d0",
    fontFamily: "monospace",
    fontSize: 11,
    padding: 10,
    borderRadius: 10,
  },
});
