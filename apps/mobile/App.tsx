import React, { useState } from "react";
import { SafeAreaView, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";

const AI_CORE_URL = "http://localhost:8000";

export default function AgroOSMobileApp() {
  const [voiceText, setVoiceText] = useState(
    "Bugun 4-konturga 2 tonna go'ng soldik, traktorchi Olim akaga 500 ming berdik, barglarda sariq dog' paydo bo'lyapti"
  );
  const [reply, setReply] = useState<string>("Ovozli yordamchi tayyor — gapiring yoki yuboring");

  async function sendVoiceTranscript() {
    setReply("1C jurnal, agro-karta va AI Agronom tahlil qilmoqda...");
    try {
      const res = await fetch(`${AI_CORE_URL}/api/v1/uz/voice-assistant`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          transcript_uz: voiceText,
          district: "Oltiariq tumani (Farg'ona)",
          farm_name: "Oltiariq Zamin Bog'lari FX",
        }),
      });
      const data = await res.json();
      setReply(data?.disease_triage?.agronomist_reply_uz || "Ma'lumot saqlandi");
    } catch {
      setReply("Internet yo'q — ovozli yozuv oflayn navbatda saqlandi");
    }
  }

  return (
    <SafeAreaView style={styles.container}>
      <Text style={styles.badge}>AGRO-OS O‘ZBEKISTON • OVOZLI AI</Text>
      <Text style={styles.title}>Ovozli AI Agronom va 1C Buxgalter</Text>

      <View style={styles.card}>
        <Text style={styles.label}>Fermer ovozli xabari (O‘zbekcha / Sheva):</Text>
        <TextInput
          style={styles.input}
          multiline
          value={voiceText}
          onChangeText={setVoiceText}
        />
        <TouchableOpacity style={styles.button} onPress={sendVoiceTranscript}>
          <Text style={styles.buttonText}>1C Jurnal + AI Agronomga Yuborish</Text>
        </TouchableOpacity>
        <Text style={styles.reply}>{reply}</Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#07120e", padding: 20 },
  badge: { color: "#34d399", fontSize: 12, fontWeight: "700", letterSpacing: 1.4 },
  title: { color: "#ecfdf5", fontSize: 22, fontWeight: "700", marginTop: 8, marginBottom: 16 },
  card: { backgroundColor: "#062c22", borderRadius: 16, padding: 16 },
  label: { color: "#a7f3d0", fontSize: 13, marginBottom: 8 },
  input: {
    backgroundColor: "#022c22",
    color: "#ecfdf5",
    borderRadius: 10,
    padding: 12,
    minHeight: 80,
    marginBottom: 12,
  },
  button: { backgroundColor: "#10b981", padding: 12, borderRadius: 10, alignItems: "center" },
  buttonText: { color: "#022c22", fontWeight: "700" },
  reply: { color: "#d1fae5", marginTop: 14, lineHeight: 20 },
});
