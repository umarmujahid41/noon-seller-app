import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import React, { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useColors } from "@/hooks/useColors";
import {
  useGetProduct,
  useUploadToNoon,
} from "@workspace/api-client-react";

type Lang = "en" | "ar";

function ListingSection({
  title,
  content,
  rtl = false,
  colors,
}: {
  title: string;
  content?: string | null;
  rtl?: boolean;
  colors: ReturnType<typeof useColors>;
}) {
  if (!content) return null;
  return (
    <View style={{ gap: 6 }}>
      <Text style={[styles.fieldLabel, { color: colors.mutedForeground }]}>{title}</Text>
      <Text
        style={[
          styles.fieldValue,
          { color: colors.foreground, textAlign: rtl ? "right" : "left" },
        ]}
      >
        {content}
      </Text>
    </View>
  );
}

export default function ProductDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const [lang, setLang] = useState<Lang>("en");

  const productId = parseInt(id ?? "0", 10);
  const { data: product, isLoading, refetch } = useGetProduct(productId);
  const uploadMutation = useUploadToNoon();

  const STATUS_COLOR: Record<string, string> = {
    draft: colors.mutedForeground,
    pending: "#f59e0b",
    submitted: "#3b82f6",
    live: "#22c55e",
    rejected: "#ef4444",
  };

  const handleUpload = () => {
    if (!product) return;
    Alert.alert(
      "Upload to Noon",
      "This will submit the listing to your Noon store. Continue?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Upload",
          onPress: async () => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
            try {
              const result = await uploadMutation.mutateAsync({ id: productId });
              refetch();
              if (result.success) {
                Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                Alert.alert(
                  "Success!",
                  `Listing uploaded.\nNoon ID: ${result.noonProductId ?? "–"}`,
                  [{ text: "OK" }]
                );
              } else {
                Alert.alert("Upload failed", result.message);
              }
            } catch {
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
              Alert.alert("Error", "Upload failed. Try again.");
            }
          },
        },
      ]
    );
  };

  if (isLoading) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        <ActivityIndicator color={colors.accent} size="large" />
      </View>
    );
  }

  if (!product) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        <Feather name="alert-circle" size={40} color={colors.mutedForeground} />
        <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>
          Product not found
        </Text>
      </View>
    );
  }

  const hasListing = !!(product.titleEn || product.titleAr);
  const status = product.status;
  const statusColor = STATUS_COLOR[status] ?? colors.mutedForeground;

  return (
    <>
      <Stack.Screen
        options={{
          title: product.name,
          headerStyle: { backgroundColor: colors.background },
          headerTintColor: colors.foreground,
          headerTitleStyle: { fontFamily: "Inter_600SemiBold", fontSize: 16 },
        }}
      />
      <ScrollView
        style={[styles.container, { backgroundColor: colors.background }]}
        contentContainerStyle={[
          styles.content,
          { paddingBottom: insets.bottom + 100 },
        ]}
      >
        {/* Status row */}
        <View style={styles.statusRow}>
          <View
            style={[
              styles.statusBadge,
              { backgroundColor: statusColor + "22", borderRadius: colors.radius },
            ]}
          >
            <Text style={[styles.statusText, { color: statusColor }]}>
              {status.toUpperCase()}
            </Text>
          </View>
          {product.noonProductId && (
            <Text style={[styles.noonId, { color: colors.mutedForeground }]}>
              ID: {product.noonProductId}
            </Text>
          )}
          {product.seoScore != null && (
            <View
              style={[
                styles.seoBadge,
                {
                  backgroundColor: colors.card,
                  borderColor: colors.border,
                  borderRadius: colors.radius,
                },
              ]}
            >
              <Feather name="bar-chart-2" size={12} color={colors.accent} />
              <Text style={[styles.seoText, { color: colors.accent }]}>
                SEO {product.seoScore}
              </Text>
            </View>
          )}
        </View>

        {/* Product meta */}
        <View
          style={[
            styles.metaCard,
            {
              backgroundColor: colors.card,
              borderColor: colors.border,
              borderRadius: colors.radius,
            },
          ]}
        >
          {[
            ["Brand", product.brandName],
            ["Category", product.category],
            ["Condition", product.condition],
            ["Price", product.price != null ? `AED ${product.price}` : null],
            ["SKU", product.sku],
          ]
            .filter(([, v]) => v)
            .map(([label, value]) => (
              <View key={label as string} style={styles.metaRow}>
                <Text style={[styles.metaLabel, { color: colors.mutedForeground }]}>
                  {label}
                </Text>
                <Text style={[styles.metaValue, { color: colors.foreground }]}>
                  {value}
                </Text>
              </View>
            ))}
        </View>

        {/* Listing tabs */}
        {hasListing ? (
          <>
            <View style={[styles.langTabs, { borderColor: colors.border, borderRadius: colors.radius }]}>
              {(["en", "ar"] as Lang[]).map((l) => (
                <TouchableOpacity
                  key={l}
                  style={[
                    styles.langTab,
                    {
                      backgroundColor:
                        lang === l ? colors.primary : "transparent",
                      borderRadius: colors.radius - 2,
                    },
                  ]}
                  onPress={() => { setLang(l); Haptics.selectionAsync(); }}
                >
                  <Text
                    style={[
                      styles.langTabText,
                      {
                        color:
                          lang === l
                            ? colors.primaryForeground
                            : colors.mutedForeground,
                      },
                    ]}
                  >
                    {l === "en" ? "English" : "العربية"}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <View
              style={[
                styles.listingCard,
                {
                  backgroundColor: colors.card,
                  borderColor: colors.border,
                  borderRadius: colors.radius,
                },
              ]}
            >
              {lang === "en" ? (
                <View style={{ gap: 16 }}>
                  <ListingSection title="Title" content={product.titleEn} colors={colors} />
                  <ListingSection title="Description" content={product.descriptionEn} colors={colors} />
                  <ListingSection title="Bullet Points" content={product.bulletPointsEn} colors={colors} />
                  <ListingSection title="Keywords" content={product.keywordsEn} colors={colors} />
                </View>
              ) : (
                <View style={{ gap: 16 }}>
                  <ListingSection title="العنوان" content={product.titleAr} rtl colors={colors} />
                  <ListingSection title="الوصف" content={product.descriptionAr} rtl colors={colors} />
                  <ListingSection title="النقاط الرئيسية" content={product.bulletPointsAr} rtl colors={colors} />
                  <ListingSection title="الكلمات المفتاحية" content={product.keywordsAr} rtl colors={colors} />
                </View>
              )}
            </View>
          </>
        ) : (
          <View
            style={[
              styles.noListingCard,
              {
                backgroundColor: colors.card,
                borderColor: colors.border,
                borderRadius: colors.radius,
              },
            ]}
          >
            <Feather name="zap" size={28} color={colors.accent} />
            <Text style={[styles.noListingTitle, { color: colors.foreground }]}>
              No listing generated yet
            </Text>
            <Text style={[styles.noListingText, { color: colors.mutedForeground }]}>
              Go back and use Generate to create an AI-powered EN + AR listing
            </Text>
          </View>
        )}

        {/* Upload button */}
        {hasListing && status !== "live" && status !== "submitted" && (
          <TouchableOpacity
            style={[
              styles.uploadBtn,
              {
                backgroundColor: colors.accent,
                borderRadius: colors.radius,
                opacity: uploadMutation.isPending ? 0.7 : 1,
              },
            ]}
            onPress={handleUpload}
            disabled={uploadMutation.isPending}
            activeOpacity={0.8}
          >
            {uploadMutation.isPending ? (
              <ActivityIndicator color="#ffffff" size="small" />
            ) : (
              <Feather name="upload-cloud" size={20} color="#ffffff" />
            )}
            <Text style={styles.uploadBtnText}>
              {uploadMutation.isPending ? "Uploading…" : "Upload to Noon"}
            </Text>
          </TouchableOpacity>
        )}
      </ScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    padding: 16,
    gap: 14,
  },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
  },
  emptyText: {
    fontSize: 16,
    fontFamily: "Inter_400Regular",
  },
  statusRow: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 8,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  statusText: {
    fontSize: 11,
    fontFamily: "Inter_700Bold",
    letterSpacing: 1,
  },
  noonId: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
  },
  seoBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderWidth: 1,
  },
  seoText: {
    fontSize: 12,
    fontFamily: "Inter_600SemiBold",
  },
  metaCard: {
    borderWidth: 1,
    overflow: "hidden",
  },
  metaRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderBottomWidth: 1,
    borderBottomColor: "transparent",
  },
  metaLabel: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
  },
  metaValue: {
    fontSize: 13,
    fontFamily: "Inter_500Medium",
    flex: 1,
    textAlign: "right",
  },
  langTabs: {
    flexDirection: "row",
    borderWidth: 1,
    padding: 3,
    gap: 3,
  },
  langTab: {
    flex: 1,
    height: 38,
    alignItems: "center",
    justifyContent: "center",
  },
  langTabText: {
    fontSize: 14,
    fontFamily: "Inter_600SemiBold",
  },
  listingCard: {
    borderWidth: 1,
    padding: 16,
  },
  fieldLabel: {
    fontSize: 11,
    fontFamily: "Inter_600SemiBold",
    letterSpacing: 0.8,
    textTransform: "uppercase",
  },
  fieldValue: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    lineHeight: 22,
  },
  noListingCard: {
    borderWidth: 1,
    padding: 24,
    alignItems: "center",
    gap: 10,
  },
  noListingTitle: {
    fontSize: 16,
    fontFamily: "Inter_600SemiBold",
  },
  noListingText: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    textAlign: "center",
  },
  uploadBtn: {
    height: 56,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
  },
  uploadBtnText: {
    color: "#ffffff",
    fontSize: 17,
    fontFamily: "Inter_600SemiBold",
  },
});
