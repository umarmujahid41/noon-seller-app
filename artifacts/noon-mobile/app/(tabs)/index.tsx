import { useAuth } from "@clerk/expo";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
import React from "react";
import {
  ActivityIndicator,
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { StatCard } from "@/components/StatCard";
import { UsageBar } from "@/components/UsageBar";
import { useColors } from "@/hooks/useColors";
import { useGetDashboardStats, useGetMe } from "@workspace/api-client-react";

export default function DashboardScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { signOut } = useAuth();

  const { data: stats, isLoading, refetch, isRefetching } = useGetDashboardStats();
  const { data: me } = useGetMe();

  const topPad = Platform.OS === "web" ? 67 : insets.top;

  const PLAN_LABELS: Record<string, string> = {
    free: "Free Plan",
    starter: "Starter",
    pro: "Pro",
  };

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={[
        styles.content,
        { paddingTop: topPad + 16, paddingBottom: insets.bottom + 80 },
      ]}
      refreshControl={
        <RefreshControl
          refreshing={isRefetching}
          onRefresh={refetch}
          tintColor={colors.accent}
        />
      }
    >
      <View style={styles.header}>
        <View>
          <Text style={[styles.greeting, { color: colors.mutedForeground }]}>
            Good day
          </Text>
          <Text style={[styles.userName, { color: colors.foreground }]}>
            {me?.name ?? me?.email?.split("@")[0] ?? "Seller"}
          </Text>
        </View>
        <View style={styles.headerRight}>
          <View
            style={[
              styles.planBadge,
              {
                backgroundColor: colors.accent + "22",
                borderRadius: colors.radius,
              },
            ]}
          >
            <Feather name="zap" size={12} color={colors.accent} />
            <Text style={[styles.planText, { color: colors.accent }]}>
              {PLAN_LABELS[me?.subscriptionPlan ?? "free"] ?? "Free"}
            </Text>
          </View>
        </View>
      </View>

      {isLoading ? (
        <ActivityIndicator color={colors.accent} style={{ marginTop: 40 }} />
      ) : (
        <>
          <View style={styles.statsGrid}>
            <StatCard
              label="Total Products"
              value={stats?.totalProducts ?? 0}
              color={colors.primary}
              icon={<Feather name="package" size={16} color={colors.primary} />}
            />
            <StatCard
              label="Live"
              value={stats?.liveProducts ?? 0}
              color="#22c55e"
              icon={<Feather name="check-circle" size={16} color="#22c55e" />}
            />
          </View>
          <View style={[styles.statsGrid, { marginTop: 10 }]}>
            <StatCard
              label="Pending"
              value={stats?.pendingProducts ?? 0}
              color="#f59e0b"
              icon={<Feather name="clock" size={16} color="#f59e0b" />}
            />
            <StatCard
              label="Drafts"
              value={stats?.draftProducts ?? 0}
              color={colors.mutedForeground}
              icon={<Feather name="file-text" size={16} color={colors.mutedForeground} />}
            />
          </View>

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
            <Text style={[styles.sectionTitle, { color: colors.foreground }]}>
              Daily Usage
            </Text>
            <UsageBar
              label="AI Generations"
              used={stats?.dailyGenerationsUsed ?? 0}
              limit={stats?.dailyGenerationsLimit ?? 3}
            />
            <View style={{ height: 12 }} />
            <UsageBar
              label="Noon Uploads"
              used={stats?.dailyUploadsUsed ?? 0}
              limit={stats?.dailyUploadsLimit ?? 3}
            />
          </View>

          <View
            style={[
              styles.storeSection,
              {
                backgroundColor: stats?.storeConnected
                  ? "#22c55e18"
                  : colors.card,
                borderColor: stats?.storeConnected ? "#22c55e44" : colors.border,
                borderRadius: colors.radius,
              },
            ]}
          >
            <Feather
              name="link"
              size={18}
              color={stats?.storeConnected ? "#22c55e" : colors.mutedForeground}
            />
            <View style={{ flex: 1 }}>
              <Text
                style={[
                  styles.storeName,
                  {
                    color: stats?.storeConnected
                      ? "#22c55e"
                      : colors.foreground,
                  },
                ]}
              >
                {stats?.storeConnected ? "Noon Store Connected" : "No Store Connected"}
              </Text>
              <Text
                style={[styles.storeSubtitle, { color: colors.mutedForeground }]}
              >
                {stats?.storeConnected
                  ? "Ready to upload listings"
                  : "Connect your Noon seller account in Settings"}
              </Text>
            </View>
            {!stats?.storeConnected && (
              <TouchableOpacity
                onPress={() => {
                  Haptics.selectionAsync();
                  router.push("/(tabs)/settings");
                }}
              >
                <Feather name="chevron-right" size={18} color={colors.mutedForeground} />
              </TouchableOpacity>
            )}
          </View>

          <TouchableOpacity
            style={[
              styles.createBtn,
              {
                backgroundColor: colors.accent,
                borderRadius: colors.radius,
              },
            ]}
            activeOpacity={0.8}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
              router.push("/(tabs)/generate");
            }}
          >
            <Feather name="plus" size={20} color="#ffffff" />
            <Text style={styles.createBtnText}>Create New Listing</Text>
          </TouchableOpacity>
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 16,
    gap: 12,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  greeting: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
  },
  userName: {
    fontSize: 20,
    fontFamily: "Inter_700Bold",
  },
  headerRight: {
    alignItems: "flex-end",
    gap: 8,
  },
  planBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  planText: {
    fontSize: 12,
    fontFamily: "Inter_600SemiBold",
  },
  statsGrid: {
    flexDirection: "row",
    gap: 10,
  },
  section: {
    padding: 16,
    borderWidth: 1,
    gap: 4,
  },
  sectionTitle: {
    fontSize: 14,
    fontFamily: "Inter_600SemiBold",
    marginBottom: 8,
  },
  storeSection: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 14,
    borderWidth: 1,
  },
  storeName: {
    fontSize: 14,
    fontFamily: "Inter_600SemiBold",
  },
  storeSubtitle: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    marginTop: 2,
  },
  createBtn: {
    height: 54,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    marginTop: 4,
  },
  createBtnText: {
    color: "#ffffff",
    fontSize: 16,
    fontFamily: "Inter_600SemiBold",
  },
});
