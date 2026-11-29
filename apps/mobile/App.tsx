import React, { useState } from "react";
import { SafeAreaView, StyleSheet, Text, TouchableOpacity, View } from "react-native";

interface OfflineFieldNote {
  id: string;
  parcelId: string;
  ndviEstimate: number;
  synced: boolean;
}

const AI_CORE_URL = "http://localhost:8000";

export default function AgroOSMobileApp() {
  const [queue, setQueue] = useState<OfflineFieldNote[]>([
    { id: "NOTE-1", parcelId: "UZ-FERG-042", ndviEstimate: 0.39, synced: false },
  ]);
  const [status, setStatus] = useState<string>("Oflayn rejim tayyor");

  async function syncPending() {
    setStatus("AI Core bilan sinxronlanmoqda...");
    try {
      const pending = queue.filter((n) => !n.synced);
      for (const item of pending) {
        await fetch(`${AI_CORE_URL}/api/v1/digital-twin/analyze`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            parcel_id: item.parcelId,
            ndvi_mean: item.ndviEstimate,
            use_llm: false,
          }),
        });
      }
      setQueue((prev) => prev.map((n) => ({ ...n, synced: true })));
      setStatus("Barcha dala yozuvlari sinxronlandi");
    } catch {
      setStatus("Internet yo'q — yozuvlar lokal xotirada saqlanmoqda");
    }
  }

  return (
    <SafeAreaView style={styles.container}>
      <Text style={styles.badge}>TERRA-MIND AI • FIELD MOBILE</Text>
      <Text style={styles.title}>AGRO-OS Dalada Oflayn Ilova</Text>
      <Text style={styles.status}>{status}</Text>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Oflayn navbat: {queue.length} ta dala kuzatuvi</Text>
        <TouchableOpacity style={styles.button} onPress={syncPending}>
          <Text style={styles.buttonText}>AI Core bilan sinxronlash</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#07120e", padding: 20 },
  badge: { color: "#34d399", fontSize: 12, fontWeight: "700", letterSpacing: 1.5 },
  title: { color: "#ecfdf5", fontSize: 24, fontWeight: "700", marginTop: 8 },
  status: { color: "#a7f3d0", marginTop: 8, marginBottom: 20 },
  card: { backgroundColor: "#062c22", borderRadius: 16, padding: 16 },
  cardTitle: { color: "#ecfdf5", fontSize: 16, marginBottom: 12 },
  button: { backgroundColor: "#10b981", padding: 12, borderRadius: 10, alignItems: "center" },
  buttonText: { color: "#022c22", fontWeight: "700" },
});
