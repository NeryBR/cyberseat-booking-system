import React, { useState } from "react";
import {
  ImageBackground,
  ScrollView,
  Pressable,
  Text,
  TextInput,
  StyleSheet,
  View,
  Modal,
  useWindowDimensions,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import {
  cities,
  defaults,
  shift,
  range,
  pad,
  quantity,
  valid,
} from "../../packages/search/search";

const tabs = ["Клубы", "Тиммейты", "Турниры"];
function Screen() {
  const [f, set] = useState(() => defaults());
  const [tab, select] = useState(0);
  const [result, show] = useState(false);
  const [error, warn] = useState(false);
  const [menu, open] = useState("");
  const { width } = useWindowDimensions();
  const options: Record<string, string[]> = {
    city: cities,
    date: range(61).map((i) => shift(f.today, i)),
    hour: range(24).map(pad),
    minute: range(60).map(pad),
    duration: range(6).map((i) => quantity(i + 1, "hours")),
    players: range(5).map((i) => quantity(i + 1, "players")),
  };
  const [h, m] = f.time.split(":");
  function choose(v: string, i: number) {
    const part =
      menu === "hour"
        ? { time: v + ":" + m }
        : menu === "minute"
          ? { time: h + ":" + v }
          : menu === "duration"
            ? { duration: 60 * (i + 1) }
            : menu === "players"
              ? { players: i + 1 }
              : { [menu]: v };
    set({ ...f, ...part });
    open("");
    show(false);
    warn(false);
  }
  function field(key: string, label: string) {
    return (
      <Pressable
        accessibilityRole="button"
        onPress={() => open(key)}
        style={s.field}
      >
        <Text style={s.light}>{label} ⌄</Text>
      </Pressable>
    );
  }
  return (
    <SafeAreaView style={s.root}>
      <StatusBar style="light" />
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ padding: 16, gap: 14 }}
      >
        <View style={s.row}>
          <Text style={[s.light, { fontWeight: "900" }]}>CYBERSEAT</Text>
          {field("city", f.city)}
        </View>
        {tab === 0 && (
          <>
            {!result && (
              <ImageBackground
                source={require("./hero.webp")}
                imageStyle={{ borderRadius: 20 }}
                style={{
                  height: Math.min(320, width * 0.72),
                  justifyContent: "flex-end",
                }}
              >
                <Text
                  style={[
                    s.title,
                    { padding: 16, backgroundColor: "#080d1899" },
                  ]}
                >
                  Собери своих
                </Text>
              </ImageBackground>
            )}
            <TextInput
              value={f.q}
              maxLength={120}
              placeholder="Название клуба"
              placeholderTextColor="#a8b7cd"
              onChangeText={(q) => {
                set({ ...f, q });
                show(false);
              }}
              style={[s.field, s.light]}
            />
            <View style={s.row}>
              {field("date", f.date.split("-").reverse().join("."))}
              {field("hour", h + " ч")}
              {field("minute", m + " мин")}
            </View>
            <View style={s.row}>
              {field("duration", quantity(f.duration / 60, "hours"))}
              {field("players", quantity(f.players, "players"))}
            </View>
            {error && (
              <Text style={s.light}>Выбери будущее время по Казахстану.</Text>
            )}
            <Pressable
              style={[s.field, { backgroundColor: "#b3ccff" }]}
              onPress={() => {
                const ok = valid(f);
                warn(!ok);
                show(ok);
              }}
            >
              <Text style={{ textAlign: "center", fontWeight: "700" }}>
                Найти места
              </Text>
            </Pressable>
          </>
        )}
        <Text style={s.title}>
          {tab ? tabs[tab] : result ? "Результаты поиска" : "Клубы рядом"}
        </Text>
        <Text style={{ color: "#abbad0", lineHeight: 23 }}>
          {f.city} ·{" "}
          {
            [
              "Пока нет опубликованных клубов",
              "Пока нет объявлений о поиске команды",
              "Пока нет открытых турниров",
            ][tab]
          }
        </Text>
      </ScrollView>
      <View style={[s.row, { padding: 14 }]}>
        {tabs.map((name, i) => (
          <Pressable
            style={{ paddingVertical: 12 }}
            key={name}
            onPress={() => select(i)}
          >
            <Text
              style={{
                color: i === tab ? "#b3ccff" : "#919db3",
                fontWeight: "700",
              }}
            >
              {name}
            </Text>
          </Pressable>
        ))}
      </View>
      <Modal
        visible={!!menu}
        transparent
        animationType="slide"
        onRequestClose={() => open("")}
      >
        <Pressable
          style={{ flex: 1, backgroundColor: "#0008" }}
          onPress={() => open("")}
        />
        <View
          style={{
            backgroundColor: "#141b28",
            maxHeight: "65%",
            padding: 22,
            borderTopLeftRadius: 24,
            borderTopRightRadius: 24,
          }}
        >
          <Pressable onPress={() => open("")}>
            <Text style={[s.light, { padding: 14, textAlign: "right" }]}>
              Закрыть ×
            </Text>
          </Pressable>
          <ScrollView>
            {options[menu]?.map((v, i) => (
              <Pressable key={v} style={s.field} onPress={() => choose(v, i)}>
                <Text style={s.light}>{v}</Text>
              </Pressable>
            ))}
          </ScrollView>
        </View>
      </Modal>
    </SafeAreaView>
  );
}
export default function App() {
  return (
    <SafeAreaProvider>
      <Screen />
    </SafeAreaProvider>
  );
}
const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#090e18" },
  row: {
    flexDirection: "row",
    gap: 7,
    alignItems: "center",
    justifyContent: "space-between",
    flexWrap: "wrap",
  },
  light: { color: "#eef4ff", fontSize: 16 },
  title: { fontSize: 30, fontWeight: "800", color: "#f3f7ff" },
  field: {
    padding: 13,
    borderRadius: 13,
    backgroundColor: "#192131",
    minHeight: 48,
    flexGrow: 1,
    marginVertical: 2,
  },
});
