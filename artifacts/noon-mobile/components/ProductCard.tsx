import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
import React from "react";
import {
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

import { useColors } from "@/hooks/useColors";

type Product = {
  id: number;
  name: string;
  brandName?: string | null;
  category?: string | null;
  condition: string;
  status: "draft" | "pending" | "submitted" | "live" | "rejected";
  seoScore?: number | null;
  titleEn?: string | null;
  titleAr?: string | null;
  updatedAt: string;
};

const STATUS_CONFIG = {
  draft: { label: "Draft", color: "#687a8f" },
  pending: { label: "Pending", color: "#f59e0b" },
  submitted: { label: "Submitted", color: "#3b82f6" },
  live: { label: "Live", color: "#22c55e" },
  rejected: { label: "Rejected", color: "#ef4444" },
};

function SeoRing({ score, size = 36 }: { score: number; size?: number }) {
  const colors = useColors();
  const color =
    score >= 80 ? "#22c55e" : score >= 60 ? "#f59e0b" : "#ef4444";
  return (
    <View
      style={[
        styles.seoRing,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          borderColor: color,
          backgroundColor: color + "22",
        },
      ]}
    >
      <Text style={[styles.seoText, { color, fontSize: size * 0.3 }]}>
        {score}
      </Text>
    </View>
  );
}

export function ProductCard({
  product,
  onDelete,
}: {
  product: Product;
  onDelete?: (id: number) => void;
}) {
  const colors = useColors();
  const router = useRouter();
  const statusConfig = STATUS_CONFIG[product.status] ?? STATUS_CONFIG.draft;

  return (
    <TouchableOpacity
      style={[
        styles.card,
        {
          backgroundColor: colors.card,
          borderColor: colors.border,
          borderRadius: colors.radius,
        },
      ]}
      activeOpacity={0.7}
      onPress={() => {
        Haptics.selectionAsync();
        router.push(`/product/${product.id}` as `/${string}`);
      }}
    >
      <View style={styles.cardContent}>
        <View style={styles.cardLeft}>
          <Text
            style={[styles.productName, { color: colors.foreground }]}
            numberOfLines={1}
          >
            {product.name}
          </Text>
          {(product.brandName || product.category) && (
            <Text
              style={[styles.productMeta, { color: colors.mutedForeground }]}
              numberOfLines={1}
            >
              {[product.brandName, product.category]
                .filter(Boolean)
                .join(" · ")}
            </Text>
          )}
          <View style={styles.badges}>
            <View
              style={[
                styles.statusBadge,
                { backgroundColor: statusConfig.color + "22" },
              ]}
            >
              <Text
                style={[styles.statusText, { color: statusConfig.color }]}
              >
                {statusConfig.label}
              </Text>
            </View>
            <View
              style={[
                styles.conditionBadge,
                { backgroundColor: colors.secondary },
              ]}
            >
              <Text
                style={[
                  styles.conditionText,
                  { color: colors.secondaryForeground },
                ]}
              >
                {product.condition}
              </Text>
            </View>
          </View>
        </View>

        <View style={styles.cardRight}>
          {product.seoScore != null && (
            <SeoRing score={product.seoScore} />
          )}
          <TouchableOpacity
            style={styles.chevron}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            onPress={() => {
              Haptics.selectionAsync();
              router.push(`/product/${product.id}` as `/${string}`);
            }}
          >
            <Feather name="chevron-right" size={18} color={colors.mutedForeground} />
          </TouchableOpacity>
        </View>
      </View>

      {!product.titleEn && (
        <View
          style={[
            styles.nolisting,
            { borderTopColor: colors.border, backgroundColor: colors.muted },
          ]}
        >
          <Feather name="zap" size={12} color={colors.accent} />
          <Text style={[styles.nolistingText, { color: colors.mutedForeground }]}>
            {" "}No listing generated yet
          </Text>
        </View>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
    marginHorizontal: 16,
    marginBottom: 10,
    overflow: "hidden",
  },
  cardContent: {
    flexDirection: "row",
    alignItems: "center",
    padding: 14,
    gap: 12,
  },
  cardLeft: {
    flex: 1,
    gap: 4,
  },
  cardRight: {
    alignItems: "center",
    gap: 8,
  },
  productName: {
    fontSize: 15,
    fontFamily: "Inter_600SemiBold",
  },
  productMeta: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
  },
  badges: {
    flexDirection: "row",
    gap: 6,
    marginTop: 2,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
  },
  statusText: {
    fontSize: 11,
    fontFamily: "Inter_600SemiBold",
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  conditionBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
  },
  conditionText: {
    fontSize: 11,
    fontFamily: "Inter_400Regular",
  },
  seoRing: {
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
  },
  seoText: {
    fontFamily: "Inter_700Bold",
  },
  chevron: {
    padding: 2,
  },
  nolisting: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderTopWidth: 1,
  },
  nolistingText: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
  },
});
