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

type BottomTab = "map" | "voice" | "finance" | "market";
const GATEWAY_URL = "http://localhost:8080";

export default function AgroOSMobileApp() {
  const [tab, setTab] = useState<BottomTab>("voice");
  const [voiceText, setVoiceText] = useState(
    "Bugun 5-konturga 300 kg selitra sepildi, 1.5 mln so'm ketdi"
  );
  const [statusMsg, setStatusMsg] = useState("Oflayn-First rejim tayyor (Gateway: 8080)");
  const [gpsPoints, setGpsPoints] = useState<GpsPoint[]>([
    { lat: 40.3864, lon: 71.7864, timestamp: Date.now() },
    { lat: 40.3864, lon: 71.7924, timestamp: Date.now() + 1000 },
    { lat: 40.391, lon: 71.7924, timestamp: Date.now() + 2000 },
    { lat: 40.391, lon: 71.7864, timestamp: Date.now() + 3000 },
  ]);

  const areaHa = computeAreaHectares(gpsPoints);
  const geoJson = buildParcelGeoJSON("UZ-OLTIARIQ-05", gpsPoints);

  async function callGatewayOrQueue(endpoint: string, payload: Record<string, unknown>) {
    setStatusMsg("Gateway orqali yuborilmoqda...");
    try {
      const res = await fetch(`${GATEWAY_URL}${endpoint}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      setStatusMsg(JSON.stringify(json.data || json, null, 2).slice(0, 480));
    } catch {
      const qLen = await enqueueOfflineAction(endpoint, payload);
      setStatusMsg(`Internet yo'q — oflayn navbatga saqlandi (${qLen} ta yozuv).`);
    }
  }

  return (
    <SafeAreaView style={styles.container}>
      <Text style={styles.badge}>TERRA-MIND AI • ANDROID & iOS</Text>
      <Text style={styles.title}>AGRO-OS Fermer Ilovasi</Text>

      <ScrollView style={styles.body}>
        {tab === "map" && (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>1. Xarita & Offline GPS Trekker</Text>
            <Text style={styles.metric}>Maydon: {areaHa} ga • Nuqtalar: {gpsPoints.length}</Text>
            <TouchableOpacity
              style={styles.btn}
              onPress={() =>
                callGatewayOrQueue("/api/v1/deeptech/full-council", {
                  parcel_id: "UZ-OLTIARIQ-05",
                  region: "Fergana Valley",
                  lat: 40.3864,
                  lon: 71.7864,
                  crop_type: "Winter Wheat",
                  area_ha: Math.max(1, areaHa),
                  mode: "farmer",
                  use_llm: false,
                })
              }
            >
              <Text style={styles.btnText}>Sentinel-2 + Virtual IoT Tahlili</Text>
            </TouchableOpacity>
            <Text style={styles.code}>{JSON.stringify(geoJson, null, 2)}</Text>
          </View>
        )}

        {tab === "voice" && (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>2. Bir Tugma Ovozli AI & Kamera</Text>
            <TextInput style={styles.input} multiline value={voiceText} onChangeText={setVoiceText} />
            <TouchableOpacity
              style={styles.btn}
              onPress={() =>
                callGatewayOrQueue("/api/v1/uz/voice-assistant", {
                  transcript_uz: voiceText,
                  district: "Oltiariq tumani",
                  farm_name: "Oltiariq Zamin Bog'lari FX",
                })
              }
            >
              <Text style={styles.btnText}>🎙 1C Jurnal + AI Agronomga Yuborish</Text>
            </TouchableOpacity>
          </View>
        )}

        {tab === "finance" && (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>3. Kassa, 1C & 1-Klik Subsidiya</Text>
            <TouchableOpacity
              style={styles.btn}
              onPress={() =>
                callGatewayOrQueue("/api/v1/uz/subsidy-autopilot", {
                  farm_name: "Oltiariq Zamin Bog'lari FX",
                  inn: "309845112",
                  district: "Oltiariq tumani",
                  parcel_id: "UZ-OLTIARIQ-05",
                  area_ha: Math.max(1, areaHa),
                  crop_type: "Uzumzor",
                })
              }
            >
              <Text style={styles.btnText}>Davlat Subsidiyamni Tekshirish</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.btn, { marginTop: 10, backgroundColor: "#065f46" }]}
              onPress={async () => {
                const res = await flushOfflineQueue();
                setStatusMsg(`Sinxronlandi: ${res.synced}, Navbatda: ${res.remaining}`);
              }}
            >
              <Text style={[styles.btnText, { color: "#ecfdf5" }]}>Oflayn Navbatni Sinxronlash</Text>
            </TouchableOpacity>
          </View>
        )}

        {tab === "market" && (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>4. B2B Bozor & Kooperatsiya</Text>
            <TouchableOpacity
              style={styles.btn}
              onPress={() =>
                callGatewayOrQueue("/api/v1/uz/cooperative/group-buy", {
                  district: "Oltiariq tumani",
                  product_name: "Ammiakli selitra",
                  retail_price_uzs_per_ton: 4200000,
                  farmer_orders: [
                    { farm_name: "Oltiariq Zamin FX", tons: 18 },
                    { farm_name: "Quva Baraka FX", tons: 26 },
                  ],
                })
              }
            >
              <Text style={styles.btnText}>Group-Buy Ulgurji Chegirmani Hisoblash</Text>
            </TouchableOpacity>
          </View>
        )}

        <View style={[styles.card, { marginTop: 12 }]}>
          <Text style={styles.status}>{statusMsg}</Text>
        </View>
      </ScrollView>

      {/* 4-Item Simple Bottom Navigation Bar */}
      <View style={styles.bottomBar}>
        {(
          [
            ["map", "Xarita"],
            ["voice", "Ovozli AI"],
            ["finance", "Kassa"],
            ["market", "Bozor"],
          ] as const
        ).map(([id, label]) => (
          <TouchableOpacity
            key={id}
            onPress={() => setTab(id)}
            style={[styles.navItem, tab === id && styles.navItemActive]}
          >
            <Text style={[styles.navText, tab === id && styles.navTextActive]}>{label}</Text>
          </TouchableOpacity>
        ))}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#06110d", padding: 16 },
  badge: { color: "#34d399", fontSize: 11, fontWeight: "700", letterSpacing: 1.2 },
  title: { color: "#ecfdf5", fontSize: 22, fontWeight: "800", marginTop: 4, marginBottom: 12 },
  body: { flex: 1 },
  card: { backgroundColor: "#062c22", borderRadius: 16, padding: 16 },
  cardTitle: { color: "#ecfdf5", fontSize: 16, fontWeight: "700", marginBottom: 12 },
  input: { backgroundColor: "#022c22", color: "#ecfdf5", borderRadius: 10, padding: 12, minHeight: 68, marginBottom: 12 },
  btn: { backgroundColor: "#10b981", borderRadius: 12, paddingVertical: 13, alignItems: "center" },
  btnText: { color: "#022c22", fontWeight: "800", fontSize: 13 },
  metric: { color: "#34d399", fontWeight: "700", marginBottom: 10 },
  code: { backgroundColor: "#021811", color: "#a7f3d0", fontSize: 11, padding: 10, borderRadius: 10, marginTop: 10 },
  status: { color: "#d1fae5", fontSize: 12, lineHeight: 18 },
  bottomBar: { flexDirection: "row", gap: 6, borderTopWidth: 1, borderTopColor: "#064e3b", paddingTop: 10 },
  navItem: { flex: 1, borderRadius: 10, paddingVertical: 10, alignItems: "center", backgroundColor: "#04221a" },
  navItemActive: { backgroundColor: "#10b981" },
  navText: { color: "#a7f3d0", fontSize: 12, fontWeight: "700" },
  navTextActive: { color: "#022c22" },
});
