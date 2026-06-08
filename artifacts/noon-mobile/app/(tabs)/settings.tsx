import { useAuth, useUser } from "@clerk/expo";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useColors } from "@/hooks/useColors";
import {
  useConnectNoonStore,
  useDisconnectNoonStore,
  useGetMe,
  useGetNoonStore,
} from "@workspace/api-client-react";

const PLAN_INFO = {
  free: { label: "Free", color: "#687a8f", gens: 3, uploads: 3 },
  starter: { label: "Starter", color: "#3b82f6", gens: 50, uploads: 20 },
  pro: { label: "Pro", color: "#f97316", gens: "Unlimited", uploads: "Unlimited" },
};

export default function SettingsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { signOut } = useAuth();
  const { user } = useUser();

  const { data: me } = useGetMe();
  const { data: store, refetch: refetchStore } = useGetNoonStore();
  const connectStore = useConnectNoonStore();
  const disconnectStore = useDisconnectNoonStore();

  const [apiKey, setApiKey] = useState("");
  const [storeName, setStoreName] = useState("");
  const [showConnect, setShowConnect] = useState(false);

  const topPad = Platform.OS === "web" ? 67 : insets.top;

  const plan = me?.subscriptionPlan ?? "free";
  const planInfo = PLAN_INFO[plan as keyof typeof PLAN_INFO] ?? PLAN_INFO.free;

  const handleConnect = async () => {
    if (!apiKey.trim()) return;
    try {
      await connectStore.mutateAsync({
        apiKey: apiKey.trim(),
        storeName: storeName.trim() || undefined,
      });
      refetchStore();
      setShowConnect(false);
      setApiKey("");
      setStoreName("");
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    }
  };

  const handleDisconnect = () => {
    Alert.alert("Disconnect Store", "Remove your Noon store connection?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Disconnect",
        style: "destructive",
        onPress: async () => {
          await disconnectStore.mutateAsync();
          refetchStore();
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
        },
      },
    ]);
  };

  const handleSignOut = () => {
    Alert.alert("Sign Out", "Are you sure you want to sign out?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Sign Out",
        style: "destructive",
        onPress: async () => {
          await signOut();
          router.replace("/sign-in");
        },
      },
    ]);
  };

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={[
        styles.content,
        { paddingTop: topPad + 16, paddingBottom: insets.bottom + 90 },
      ]}
    >
      <Text style={[styles.pageTitle, { color: colors.foreground }]}>Settings</Text>

      {/* Account */}
      <View
        style={[
          styles.section,
          {
            backgroundColor: colors.card,
            borderColor: colors.border,
            borderRadius: colors.radius,
          },
        ]}
      >
        <Text style={[styles.sectionTitle, { color: colors.mutedForeground }]}>
          ACCOUNT
        </Text>
        <View style={styles.row}>
          <View
            style={[
              styles.avatar,
              { backgroundColor: colors.primary, borderRadius: 999 },
            ]}
          >
            <Text style={styles.avatarText}>
              {(me?.name ?? me?.email ?? "U")[0].toUpperCase()}
            </Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.rowTitle, { color: colors.foreground }]}>
              {me?.name ?? "Account"}
            </Text>
            <Text style={[styles.rowSub, { color: colors.mutedForeground }]}>
              {me?.email}
            </Text>
          </View>
        </View>
      </View>

      {/* Plan */}
      <View
        style={[
          styles.section,
          {
            backgroundColor: colors.card,
            borderColor: colors.border,
            borderRadius: colors.radius,
          },
        ]}
      >
        <Text style={[styles.sectionTitle, { color: colors.mutedForeground }]}>
          SUBSCRIPTION
        </Text>
        <View style={styles.planRow}>
          <View
            style={[
              styles.planBadge,
              {
                backgroundColor: planInfo.color + "22",
                borderRadius: colors.radius,
              },
            ]}
          >
            <Text style={[styles.planLabel, { color: planInfo.color }]}>
              {planInfo.label}
            </Text>
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={[styles.planDetail, { color: colors.foreground }]}>
              {typeof planInfo.gens === "number" ? `${planInfo.gens} generations/day` : "Unlimited generations"}
            </Text>
            <Text style={[styles.planDetail, { color: colors.mutedForeground }]}>
              {typeof planInfo.uploads === "number" ? `${planInfo.uploads} uploads/day` : "Unlimited uploads"}
            </Text>
          </View>
        </View>
      </View>

      {/* Noon Store */}
      <View
        style={[
          styles.section,
          {
            backgroundColor: colors.card,
            borderColor: colors.border,
            borderRadius: colors.radius,
          },
        ]}
      >
        <Text style={[styles.sectionTitle, { color: colors.mutedForeground }]}>
          NOON STORE
        </Text>

        {store ? (
          <>
            <View style={styles.row}>
              <View
                style={[
                  styles.storeIcon,
                  {
                    backgroundColor: store.isVerified ? "#22c55e22" : "#f59e0b22",
                    borderRadius: colors.radius,
                  },
                ]}
              >
                <Feather
                  name={store.isVerified ? "check-circle" : "alert-circle"}
                  size={20}
                  color={store.isVerified ? "#22c55e" : "#f59e0b"}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.rowTitle, { color: colors.foreground }]}>
                  {store.storeName ?? "Connected Store"}
                </Text>
                <Text style={[styles.rowSub, { color: colors.mutedForeground }]}>
                  {store.isVerified ? "Verified · Ready to upload" : "Pending verification"}
                </Text>
              </View>
            </View>
            <TouchableOpacity
              style={[
                styles.destructiveBtn,
                {
                  borderColor: colors.destructive + "44",
                  borderRadius: colors.radius,
                },
              ]}
              onPress={handleDisconnect}
            >
              <Feather name="x" size={16} color={colors.destructive} />
              <Text style={[styles.destructiveBtnText, { color: colors.destructive }]}>
                Disconnect Store
              </Text>
            </TouchableOpacity>
          </>
        ) : showConnect ? (
          <View style={{ gap: 10 }}>
            <TextInput
              style={[
                styles.input,
                {
                  backgroundColor: colors.background,
                  borderColor: colors.border,
                  color: colors.foreground,
                  borderRadius: colors.radius,
                },
              ]}
              value={storeName}
              onChangeText={setStoreName}
              placeholder="Store name (optional)"
              placeholderTextColor={colors.mutedForeground}
            />
            <TextInput
              style={[
                styles.input,
                {
                  backgroundColor: colors.background,
                  borderColor: colors.border,
                  color: colors.foreground,
                  borderRadius: colors.radius,
                },
              ]}
              value={apiKey}
              onChangeText={setApiKey}
              placeholder="Noon API key *"
              placeholderTextColor={colors.mutedForeground}
              autoCapitalize="none"
              autoCorrect={false}
            />
            <View style={{ flexDirection: "row", gap: 10 }}>
              <TouchableOpacity
                style={[
                  styles.cancelBtn,
                  { backgroundColor: colors.secondary, borderRadius: colors.radius, flex: 1 },
                ]}
                onPress={() => setShowConnect(false)}
              >
                <Text style={[styles.cancelBtnText, { color: colors.secondaryForeground }]}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.connectBtn,
                  {
                    backgroundColor: colors.primary,
                    borderRadius: colors.radius,
                    flex: 2,
                    opacity: connectStore.isPending ? 0.7 : 1,
                  },
                ]}
                onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium); handleConnect(); }}
                disabled={connectStore.isPending}
              >
                {connectStore.isPending ? (
                  <ActivityIndicator color="#fff" size="small" />
                ) : (
                  <Text style={styles.connectBtnText}>Connect</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        ) : (
          <TouchableOpacity
            style={[
              styles.connectBtn,
              { backgroundColor: colors.primary, borderRadius: colors.radius },
            ]}
            onPress={() => setShowConnect(true)}
          >
            <Feather name="link" size={16} color="#ffffff" />
            <Text style={styles.connectBtnText}>Connect Noon Store</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Sign out */}
      <TouchableOpacity
        style={[
          styles.signOutBtn,
          {
            backgroundColor: colors.card,
            borderColor: colors.border,
            borderRadius: colors.radius,
          },
        ]}
        onPress={handleSignOut}
      >
        <Feather name="log-out" size={18} color={colors.destructive} />
        <Text style={[styles.signOutText, { color: colors.destructive }]}>
          Sign Out
        </Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 16,
    gap: 14,
  },
  pageTitle: {
    fontSize: 26,
    fontFamily: "Inter_700Bold",
  },
  section: {
    borderWidth: 1,
    padding: 16,
    gap: 12,
  },
  sectionTitle: {
    fontSize: 11,
    fontFamily: "Inter_600SemiBold",
    letterSpacing: 1,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  avatar: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: {
    color: "#ffffff",
    fontSize: 18,
    fontFamily: "Inter_700Bold",
  },
  rowTitle: {
    fontSize: 15,
    fontFamily: "Inter_600SemiBold",
  },
  rowSub: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    marginTop: 2,
  },
  planRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  planBadge: {
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  planLabel: {
    fontSize: 14,
    fontFamily: "Inter_700Bold",
  },
  planDetail: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
  },
  storeIcon: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  input: {
    height: 48,
    paddingHorizontal: 14,
    fontSize: 15,
    fontFamily: "Inter_400Regular",
    borderWidth: 1,
  },
  connectBtn: {
    height: 48,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  connectBtnText: {
    color: "#ffffff",
    fontSize: 15,
    fontFamily: "Inter_600SemiBold",
  },
  cancelBtn: {
    height: 48,
    alignItems: "center",
    justifyContent: "center",
  },
  cancelBtnText: {
    fontSize: 15,
    fontFamily: "Inter_500Medium",
  },
  destructiveBtn: {
    height: 44,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderWidth: 1,
  },
  destructiveBtnText: {
    fontSize: 14,
    fontFamily: "Inter_500Medium",
  },
  signOutBtn: {
    height: 54,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    borderWidth: 1,
  },
  signOutText: {
    fontSize: 15,
    fontFamily: "Inter_600SemiBold",
  },
});
