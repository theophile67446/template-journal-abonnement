import { Pressable, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { Colors, Spacing } from "@/constants/theme";

type Props = {
    title?: string;
    back?: boolean;
    left?: React.ReactNode;
    center?: React.ReactNode;
    right?: React.ReactNode;
};

export function PageHeader({ title, back = false, left, center, right }: Props) {
    const router = useRouter();
    const insets = useSafeAreaInsets();

    return (
        <View style={[styles.container, { paddingTop: insets.top }]}>
            <View style={styles.row}>
                {back ? (
                    <Pressable onPress={() => router.back()} hitSlop={12} style={styles.backBtn}>
                        <Ionicons name="arrow-back" size={24} color={Colors.text} />
                    </Pressable>
                ) : left ? (
                    <View style={styles.leftSlot}>{left}</View>
                ) : null}

                {center ? (
                    <View style={styles.centerSlot}>{center}</View>
                ) : title ? (
                    <Text style={styles.title} numberOfLines={1}>{title}</Text>
                ) : <View style={styles.centerSlot} />}

                {right ? <View style={styles.rightSlot}>{right}</View> : null}
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        backgroundColor: Colors.bg,
        borderBottomWidth: 1,
        borderBottomColor: Colors.border,
    },
    row: {
        flexDirection: "row",
        alignItems: "center",
        height: 56,
        paddingHorizontal: Spacing.md,
        gap: 12,
    },
    backBtn: {
        width: 36,
        height: 36,
        borderRadius: 18,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: "rgba(0,0,0,0.05)",
    },
    leftSlot: {
        marginRight: 8,
    },
    title: {
        flex: 1,
        fontSize: 18,
        fontWeight: "700",
        color: Colors.text,
    },
    centerSlot: {
        flex: 1,
        alignItems: "center",
        justifyContent: "center",
    },
    rightSlot: {
        marginLeft: "auto",
        flexDirection: "row",
        alignItems: "center",
        gap: Spacing.sm,
    },
});
