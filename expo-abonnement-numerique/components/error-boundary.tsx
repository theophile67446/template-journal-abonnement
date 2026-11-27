import React, { Component, ErrorInfo, ReactNode } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

/**
 * Global error boundary that catches unhandled JS errors in the component tree
 * and renders a fallback UI instead of crashing the entire app.
 */
export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("[ErrorBoundary] Caught error:", error.message);
    console.error("[ErrorBoundary] Component stack:", info.componentStack);
  }

  private handleRetry = () => {
    this.setState({ hasError: false, error: null });
  };

  render() {
    if (this.state.hasError) {
      return (
        <View style={s.container}>
          <View style={s.card}>
            <View style={s.iconWrap}>
              <Ionicons name="warning-outline" size={48} color="#d97706" />
            </View>
            <Text style={s.title}>Une erreur est survenue</Text>
            <Text style={s.subtitle}>
              L'application a rencontré un problème inattendu. Vous pouvez réessayer ou redémarrer l'application.
            </Text>

            {__DEV__ && this.state.error && (
              <ScrollView style={s.detailsBox} contentContainerStyle={{ paddingBottom: 8 }}>
                <Text style={s.detailsText}>
                  {this.state.error.name}: {this.state.error.message}
                </Text>
              </ScrollView>
            )}

            <Pressable style={s.retryBtn} onPress={this.handleRetry}>
              <Ionicons name="refresh-outline" size={18} color="#fff" />
              <Text style={s.retryText}>Réessayer</Text>
            </Pressable>
          </View>
        </View>
      );
    }

    return this.props.children;
  }
}

const s = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f6f3ed",
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
  card: {
    backgroundColor: "#fff",
    borderRadius: 16,
    padding: 28,
    alignItems: "center",
    width: "100%",
    maxWidth: 380,
    shadowColor: "#000",
    shadowOpacity: 0.06,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 8,
    elevation: 3,
  },
  iconWrap: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: "#fef3c7",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },
  title: {
    fontSize: 18,
    fontWeight: "800",
    color: "#1b4332",
    textAlign: "center",
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    color: "#647067",
    textAlign: "center",
    lineHeight: 20,
    marginBottom: 20,
  },
  detailsBox: {
    backgroundColor: "#fef2f2",
    borderRadius: 8,
    padding: 12,
    maxHeight: 120,
    width: "100%",
    marginBottom: 20,
  },
  detailsText: {
    fontSize: 11,
    color: "#b91c1c",
    fontFamily: "monospace",
  },
  retryBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "#1b4332",
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 10,
  },
  retryText: {
    color: "#fff",
    fontSize: 15,
    fontWeight: "700",
  },
});
