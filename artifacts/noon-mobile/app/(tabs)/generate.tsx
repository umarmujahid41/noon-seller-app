import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import {
  ActivityIndicator,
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
  useCreateProduct,
  useGenerateListing,
  useUpdateProduct,
} from "@workspace/api-client-react";

type Condition = "new" | "used" | "refurbished";
const CONDITIONS: Condition[] = ["new", "used", "refurbished"];

export default function GenerateScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const [name, setName] = useState("");
  const [brandName, setBrandName] = useState("");
  const [category, setCategory] = useState("");
  const [condition, setCondition] = useState<Condition>("new");
  const [features, setFeatures] = useState("");
  const [specifications, setSpecifications] = useState("");
  const [price, setPrice] = useState("");
  const [generating, setGenerating] = useState(false);
  const [step, setStep] = useState<"form" | "done">("form");
  const [createdId, setCreatedId] = useState<number | null>(null);

  const createProduct = useCreateProduct();
  const generateListing = useGenerateListing();
  const updateProduct = useUpdateProduct();

  const topPad = Platform.OS === "web" ? 67 : insets.top;

  const handleGenerate = async () => {
    if (!name.trim()) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setGenerating(true);
    try {
      const product = await createProduct.mutateAsync({
        name: name.trim(),
        brandName: brandName.trim() || undefined,
        category: category.trim() || undefined,
        condition,
        features: features.trim() || undefined,
        specifications: specifications.trim() || undefined,
        price: price ? parseFloat(price) : undefined,
      });

      const listing = await generateListing.mutateAsync({
        productId: product.id,
        name: product.name,
        brandName: product.brandName ?? undefined,
        category: product.category ?? undefined,
        features: product.features ?? undefined,
        specifications: product.specifications ?? undefined,
        condition: product.condition,
      });

      await updateProduct.mutateAsync({
        id: product.id,
        ...listing,
      });

      setCreatedId(product.id);
      setStep("done");
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } finally {
      setGenerating(false);
    }
  };

  const reset = () => {
    setName("");
    setBrandName("");
    setCategory("");
    setCondition("new");
    setFeatures("");
    setSpecifications("");
    setPrice("");
    setStep("form");
    setCreatedId(null);
  };

  const inputStyle = [
    styles.input,
    {
      backgroundColor: colors.card,
      borderColor: colors.border,
      color: colors.foreground,
      borderRadius: colors.radius,
    },
  ];

  if (step === "done" && createdId != null) {
    return (
      <View
        style={[
          styles.container,
          { backgroundColor: colors.background, paddingTop: topPad + 20 },
        ]}
      >
        <View style={styles.successWrap}>
          <View
            style={[
              styles.successIcon,
              { backgroundColor: "#22c55e22", borderRadius: 999 },
            ]}
          >
            <Feather name="check" size={36} color="#22c55e" />
          </View>
          <Text style={[styles.successTitle, { color: colors.foreground }]}>
            Listing Generated!
          </Text>
          <Text
            style={[styles.successSubtitle, { color: colors.mutedForeground }]}
          >
            Your AI-powered EN + AR listing is ready.
          </Text>
          <TouchableOpacity
            style={[
              styles.primaryBtn,
              { backgroundColor: colors.primary, borderRadius: colors.radius },
            ]}
            onPress={() => router.push(`/product/${createdId}` as `/${string}`)}
          >
            <Feather name="eye" size={18} color="#ffffff" />
            <Text style={styles.primaryBtnText}>Preview Listing</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.secondaryBtn,
              {
                backgroundColor: colors.secondary,
                borderRadius: colors.radius,
              },
            ]}
            onPress={reset}
          >
            <Feather name="plus" size={18} color={colors.secondaryForeground} />
            <Text
              style={[styles.secondaryBtnText, { color: colors.secondaryForeground }]}
            >
              Create Another
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={[
        styles.content,
        {
          paddingTop: topPad + 16,
          paddingBottom: insets.bottom + 100,
        },
      ]}
      keyboardShouldPersistTaps="handled"
    >
      <Text style={[styles.pageTitle, { color: colors.foreground }]}>
        New Listing
      </Text>
      <Text style={[styles.pageSubtitle, { color: colors.mutedForeground }]}>
        Fill in the details — AI generates the bilingual copy
      </Text>

      <View
        style={[
          styles.card,
          {
            backgroundColor: colors.card,
            borderColor: colors.border,
            borderRadius: colors.radius,
          },
        ]}
      >
        <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>
          PRODUCT INFO
        </Text>

        <TextInput
          style={inputStyle}
          value={name}
          onChangeText={setName}
          placeholder="Product name *"
          placeholderTextColor={colors.mutedForeground}
          autoCapitalize="words"
        />
        <TextInput
          style={inputStyle}
          value={brandName}
          onChangeText={setBrandName}
          placeholder="Brand name"
          placeholderTextColor={colors.mutedForeground}
        />
        <TextInput
          style={inputStyle}
          value={category}
          onChangeText={setCategory}
          placeholder="Category (e.g. Electronics)"
          placeholderTextColor={colors.mutedForeground}
        />
        <TextInput
          style={inputStyle}
          value={price}
          onChangeText={setPrice}
          placeholder="Price (AED)"
          placeholderTextColor={colors.mutedForeground}
          keyboardType="decimal-pad"
        />
      </View>

      <View
        style={[
          styles.card,
          {
            backgroundColor: colors.card,
            borderColor: colors.border,
            borderRadius: colors.radius,
          },
        ]}
      >
        <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>
          CONDITION
        </Text>
        <View style={styles.conditionRow}>
          {CONDITIONS.map((c) => (
            <TouchableOpacity
              key={c}
              style={[
                styles.conditionBtn,
                {
                  backgroundColor:
                    condition === c ? colors.primary : colors.secondary,
                  borderRadius: colors.radius,
                  flex: 1,
                },
              ]}
              onPress={() => setCondition(c)}
            >
              <Text
                style={[
                  styles.conditionText,
                  {
                    color:
                      condition === c
                        ? colors.primaryForeground
                        : colors.secondaryForeground,
                  },
                ]}
              >
                {c.charAt(0).toUpperCase() + c.slice(1)}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <View
        style={[
          styles.card,
          {
            backgroundColor: colors.card,
            borderColor: colors.border,
            borderRadius: colors.radius,
          },
        ]}
      >
        <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>
          DETAILS (optional but improves quality)
        </Text>
        <TextInput
          style={[...inputStyle, styles.textarea]}
          value={features}
          onChangeText={setFeatures}
          placeholder="Key features (one per line)"
          placeholderTextColor={colors.mutedForeground}
          multiline
          numberOfLines={4}
          textAlignVertical="top"
        />
        <TextInput
          style={[...inputStyle, styles.textarea]}
          value={specifications}
          onChangeText={setSpecifications}
          placeholder="Specifications (dimensions, weight, etc.)"
          placeholderTextColor={colors.mutedForeground}
          multiline
          numberOfLines={4}
          textAlignVertical="top"
        />
      </View>

      <TouchableOpacity
        style={[
          styles.generateBtn,
          {
            backgroundColor: name.trim() ? colors.accent : colors.muted,
            borderRadius: colors.radius,
            opacity: generating ? 0.8 : 1,
          },
        ]}
        onPress={handleGenerate}
        disabled={generating || !name.trim()}
        activeOpacity={0.8}
      >
        {generating ? (
          <>
            <ActivityIndicator color="#ffffff" size="small" />
            <Text style={styles.generateBtnText}>Generating…</Text>
          </>
        ) : (
          <>
            <Feather name="zap" size={20} color="#ffffff" />
            <Text style={styles.generateBtnText}>Generate Listing</Text>
          </>
        )}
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
  pageSubtitle: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    marginTop: -6,
    marginBottom: 4,
  },
  card: {
    padding: 16,
    borderWidth: 1,
    gap: 10,
  },
  sectionLabel: {
    fontSize: 11,
    fontFamily: "Inter_600SemiBold",
    letterSpacing: 1,
    marginBottom: 2,
  },
  input: {
    height: 48,
    paddingHorizontal: 14,
    fontSize: 15,
    fontFamily: "Inter_400Regular",
    borderWidth: 1,
  },
  textarea: {
    height: 96,
    paddingTop: 12,
    paddingBottom: 12,
  },
  conditionRow: {
    flexDirection: "row",
    gap: 8,
  },
  conditionBtn: {
    height: 40,
    alignItems: "center",
    justifyContent: "center",
  },
  conditionText: {
    fontSize: 13,
    fontFamily: "Inter_500Medium",
  },
  generateBtn: {
    height: 56,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    marginTop: 4,
  },
  generateBtnText: {
    color: "#ffffff",
    fontSize: 17,
    fontFamily: "Inter_600SemiBold",
  },
  successWrap: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 16,
    paddingHorizontal: 32,
  },
  successIcon: {
    width: 88,
    height: 88,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 8,
  },
  successTitle: {
    fontSize: 24,
    fontFamily: "Inter_700Bold",
  },
  successSubtitle: {
    fontSize: 15,
    fontFamily: "Inter_400Regular",
    textAlign: "center",
  },
  primaryBtn: {
    height: 52,
    width: "100%",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    marginTop: 8,
  },
  primaryBtnText: {
    color: "#ffffff",
    fontSize: 16,
    fontFamily: "Inter_600SemiBold",
  },
  secondaryBtn: {
    height: 48,
    width: "100%",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  secondaryBtnText: {
    fontSize: 15,
    fontFamily: "Inter_500Medium",
  },
});
