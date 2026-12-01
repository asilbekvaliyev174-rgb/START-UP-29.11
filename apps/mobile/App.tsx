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
import { enqueueOfflineAction, flushOfflineQueue } from "./src/services/offlineSync";

type BottomTab = "dala" | "kassa" | "voice" | "subsidiya" | "bozor";
const GATEWAY_URL = "http://localhost:8080";

export default function AgroOSMobileApp() {
  const [tab, setTab] = useState<BottomTab>("voice");
  const [daylight, setDaylight] = useState(false); // High-Contrast Sunlight Mode
  const [voiceText, setVoiceText] = useState(
    "Bugun 5-konturga 300 kg selitra sepildi, 1.5 mln so'm ketdi"
  );
  const [statusMsg, setStatusMsg] = useState("Tayyor — 1 tugma bosib gapiring");
  const [gpsPoints] = useState<GpsPoint[]>([
    { lat: 40.3864, lon: 71.7864, timestamp: Date.now() },
    { lat: 40.3864, lon: 71.7924, timestamp: Date.now() + 1000 },
    { lat: 40.391, lon: 71.7924, timestamp: Date.now() + 2000 },
    { lat: 40.391, lon: 71.7864, timestamp: Date.now() + 3000 },
  ]);

  const areaHa = computeAreaHectares(gpsPoints);
  const geoJson = buildParcelGeoJSON("UZ-OLTIARIQ-05", gpsPoints);

  const bg = daylight ? "#FFFFFF" : "#090B0E";
  const cardBg = daylight ? "#F3F4F6" : "#111418";
  const ink = daylight ? "#000000" : "#F3F5F7";
  const border = daylight ? "#000000" : "#232830";

  async function sendOrQueue(endpoint: string, payload: Record<string, unknown>) {
    setStatusMsg("Yuborilmoqda...");
    try {
      const res = await fetch(`${GATEWAY_URL}${endpoint}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      setStatusMsg(JSON.stringify(json.data || json, null, 2).slice(0, 360));
    } catch {
      const n = await enqueueOfflineAction(endpoint, payload);
      setStatusMsg(`Oflayn saqlandi (${n} ta yozuv). Internet chiqqanda avtomatik yuboriladi.`);
    }
  }

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: bg }]}>
      <View style={styles.topRow}>
        <View>
          <Text style={styles.kicker}>TERRA-MIND AI • MOBILE</Text>
          <Text style={[styles.heading, { color: ink }]}>Oltiariq 5-kontur</Text>
        </View>
        <TouchableOpacity
          onPress={() => setDaylight((v) => !v)}
          style={[styles.dayBtn, { borderColor: border }]}
        >
          <Text style={[styles.dayBtnText, { color: ink }]}>
            {daylight ? "🌙 Tungi" : "☀️ Quyosh"}
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.content}>
        {tab === "dala" && (
          <View style={[styles.card, { backgroundColor: cardBg, borderColor: border }]}>
            <Text style={[styles.cardLabel, { color: ink }]}>Dala Maydoni (Offline GPS)</Text>
            <Text style={styles.bigNum}>{areaHa} ga</Text>
            <TouchableOpacity
              style={styles.cta}
              onPress={() =>
                sendOrQueue("/api/v1/deeptech/full-council", {
                  parcel_id: "UZ-OLTIARIQ-05",
                  region: "Fergana",
                  lat: 40.3864,
                  lon: 71.7864,
                  crop_type: "Winter Wheat",
                  area_ha: Math.max(1, areaHa),
                  mode: "farmer",
                  use_llm: false,
                })
              }
            >
              <Text style={styles.ctaText}>Sentinel-2 Holatini Tekshirish</Text>
            </TouchableOpacity>
            <Text style={[styles.note, { color: ink }]}>{JSON.stringify(geoJson?.properties)}</Text>
          </View>
        )}

        {tab === "kassa" && (
          <View style={[styles.card, { backgroundColor: cardBg, borderColor: border }]}>
            <Text style={[styles.cardLabel, { color: ink }]}>Bugungi 1C Xarajatlar</Text>
            <Text style={styles.bigNum}>2 000 000 so‘m</Text>
            <TouchableOpacity
              style={styles.cta}
              onPress={async () => {
                const r = await flushOfflineQueue();
                setStatusMsg(`Sinxronlandi: ${r.synced}, Navbatda: ${r.remaining}`);
              }}
            >
              <Text style={styles.ctaText}>Oflayn Kassani Sinxronlash</Text>
            </TouchableOpacity>
          </View>
        )}

        {tab === "voice" && (
          <View style={[styles.card, { backgroundColor: cardBg, borderColor: border }]}>
            <Text style={[styles.cardLabel, { color: ink }]}>Ovozli O‘zbekcha AI Yordamchi</Text>
            <TextInput
              style={[styles.input, { color: ink, borderColor: border }]}
              multiline
              value={voiceText}
              onChangeText={setVoiceText}
            />
            <TouchableOpacity
              style={styles.cta}
              onPress={() =>
                sendOrQueue("/api/v1/uz/voice-assistant", {
                  transcript_uz: voiceText,
                  district: "Oltiariq tumani",
                  farm_name: "Oltiariq Zamin FX",
                })
              }
            >
              <Text style={styles.ctaText}>🎙 1C Jurnal va AI Agronomga Yuborish</Text>
            </TouchableOpacity>
          </View>
        )}

        {tab === "subsidiya" && (
          <View style={[styles.card, { backgroundColor: cardBg, borderColor: border }]}>
            <Text style={[styles.cardLabel, { color: ink }]}>Mavjud Davlat Subsidiyasi</Text>
            <Text style={styles.bigNum}>775 mln so‘m</Text>
            <TouchableOpacity
              style={styles.cta}
              onPress={() =>
                sendOrQueue("/api/v1/uz/subsidy-autopilot", {
                  farm_name: "Oltiariq Zamin FX",
                  inn: "309845112",
                  district: "Oltiariq tumani",
                  parcel_id: "UZ-OLTIARIQ-05",
                  area_ha: Math.max(1, areaHa),
                  crop_type: "Uzumzor",
                })
              }
            >
              <Text style={styles.ctaText}>1 Tugmada Ariza Tayyorlash</Text>
            </TouchableOpacity>
          </View>
        )}

        {tab === "bozor" && (
          <View style={[styles.card, { backgroundColor: cardBg, borderColor: border }]}>
            <Text style={[styles.cardLabel, { color: ink }]}>Kooperatsiya Chegirmasi</Text>
            <Text style={styles.bigNum}>-15% ulgurji</Text>
            <TouchableOpacity
              style={styles.cta}
              onPress={() =>
                sendOrQueue("/api/v1/uz/cooperative/group-buy", {
                  district: "Oltiariq tumani",
                  product_name: "Selitra",
                  retail_price_uzs_per_ton: 4200000,
                  farmer_orders: [{ farm_name: "Oltiariq Zamin FX", tons: 44 }],
                })
              }
            >
              <Text style={styles.ctaText}>Buyurtmaga Qo‘shilish</Text>
            </TouchableOpacity>
          </View>
        )}

        <View style={[styles.card, { backgroundColor: cardBg, borderColor: border, marginTop: 12 }]}>
          <Text style={[styles.note, { color: ink }]}>{statusMsg}</Text>
        </View>
      </ScrollView>

      {/* Apple HIG Thumb-Zone Bottom Bar: Dala | Kassa | [🎙 AI] | Subsidiya | Bozor */}
      <View style={[styles.bottomBar, { backgroundColor: cardBg, borderColor: border }]}>
        {(
          [
            ["dala", "Dala"],
            ["kassa", "Kassa"],
            ["voice", "🎙 AI"],
            ["subsidiya", "Subsidiya"],
            ["bozor", "Bozor"],
          ] as const
        ).map(([id, label]) => {
          const isCenter = id === "voice";
          const active = tab === id;
          return (
            <TouchableOpacity
              key={id}
              onPress={() => setTab(id)}
              style={[
                styles.navBtn,
                isCenter && styles.centerMicBtn,
                active && !isCenter && styles.navBtnActive,
              ]}
            >
              <Text
                style={[
                  styles.navText,
                  { color: active || isCenter ? "#022C22" : ink },
                ]}
              >
                {label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, paddingHorizontal: 16, paddingTop: 12 },
  topRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 14 },
  kicker: { color: "#10B981", fontSize: 11, fontWeight: "700", letterSpacing: 1.1 },
  heading: { fontSize: 22, fontWeight: "800", marginTop: 2 },
  dayBtn: { borderWidth: 1.5, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 6 },
  dayBtnText: { fontSize: 12, fontWeight: "700" },
  content: { flex: 1 },
  card: { borderWidth: 1, borderRadius: 16, padding: 18 },
  cardLabel: { fontSize: 13, fontWeight: "600", opacity: 0.8 },
  bigNum: { color: "#10B981", fontSize: 30, fontWeight: "800", fontVariant: ["tabular-nums"], marginVertical: 10 },
  input: { borderWidth: 1, borderRadius: 12, padding: 12, minHeight: 72, marginVertical: 10, fontSize: 14 },
  cta: { backgroundColor: "#10B981", borderRadius: 12, paddingVertical: 14, alignItems: "center" },
  ctaText: { color: "#022C22", fontSize: 14, fontWeight: "800" },
  note: { marginTop: 10, fontSize: 12, lineHeight: 18 },
  bottomBar: { flexDirection: "row", alignItems: "center", gap: 6, borderTopWidth: 1, paddingVertical: 10 },
  navBtn: { flex: 1, alignItems: "center", paddingVertical: 10, borderRadius: 10 },
  navBtnActive: { backgroundColor: "#10B981" },
  centerMicBtn: { backgroundColor: "#10B981", borderRadius: 24, paddingVertical: 14, marginTop: -14 },
  navText: { fontSize: 11, fontWeight: "800" },
});
