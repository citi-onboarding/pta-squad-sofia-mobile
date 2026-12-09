import { Stack, Tabs } from "expo-router";
import { type Ref } from "react";
import { Pressable, View } from "react-native";

import { SignOutAction } from "@/features/auth";
import { colors, fontFamily } from "@/styles/tokens";

import { SessionEntry } from "./session-entry";
import { useSession } from "./session-provider";

export function SessionNavigation() {
  const { status } = useSession();
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Protected guard={status !== "authenticated"}>
        <Stack.Screen name="index" />
      </Stack.Protected>
      <Stack.Protected
        guard={status === "authenticated" || status === "restoring"}
      >
        <Stack.Screen name="(manager)" />
      </Stack.Protected>
    </Stack>
  );
}

export function ManagerTabs() {
  const { status, signOut } = useSession();
  if (status !== "authenticated") return <SessionEntry />;

  return (
    <Tabs
      initialRouteName="inicio"
      backBehavior="initialRoute"
      screenOptions={{
        headerTitleStyle: {
          color: colors.primary,
          fontFamily: fontFamily.display[0],
        },
        headerRight: () => (
          <View className="pr-2">
            <SignOutAction signOut={signOut} />
          </View>
        ),
        tabBarStyle: { backgroundColor: colors.primary },
        tabBarActiveTintColor: colors.accent,
        tabBarInactiveTintColor: colors["on-primary-muted"],
        tabBarLabelStyle: { fontFamily: fontFamily.semibold[0] },
        tabBarButton: ({ children, style, ref, ...props }) => (
          <Pressable
            {...props}
            ref={ref as Ref<View>}
            role="tab"
            style={[style, { minHeight: 44, minWidth: 44 }]}
          >
            {children}
          </Pressable>
        ),
      }}
    >
      <Tabs.Screen
        name="inicio"
        options={{ title: "Início", tabBarAccessibilityLabel: "Início" }}
      />
      <Tabs.Screen
        name="clientes-em-risco"
        options={{
          title: "Clientes em risco",
          tabBarAccessibilityLabel: "Clientes em risco",
        }}
      />
    </Tabs>
  );
}
