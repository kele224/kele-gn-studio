import React from "react";
import { SafeAreaView, Text, View, StyleSheet } from "react-native";

export default function App() {
  return (
    <SafeAreaView style={styles.root}>
      <View style={styles.center}>
        <Text style={styles.title}>{{APP_NAME}}</Text>
        <Text style={styles.sub}>React Native / Expo — {{SIGNATURE}}</Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#071914" },
  center: { flex: 1, alignItems: "center", justifyContent: "center", padding: 24 },
  title: { fontSize: 28, fontWeight: "700", color: "#d4af37", marginBottom: 8 },
  sub: { fontSize: 15, color: "#9eb3a9", textAlign: "center" }
});
