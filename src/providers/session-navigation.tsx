import { Stack, Tabs } from "expo-router";
import { type Ref } from "react";
import { type ColorValue, Pressable, View, type ViewStyle } from "react-native";
import Svg, { Path } from "react-native-svg";

import { SignOutAction } from "@/features/auth";
import { colors, fontFamily } from "@/styles/tokens";

import { SessionEntry } from "./session-entry";
import { useSession } from "./session-provider";

export function SessionNavigation() {
  const { status } = useSession();
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Protected
        guard={status !== "authenticated" && status !== "offline"}
      >
        <Stack.Screen name="index" />
      </Stack.Protected>
      <Stack.Protected
        guard={
          status === "authenticated" ||
          status === "offline" ||
          status === "restoring"
        }
      >
        <Stack.Screen name="(manager)" />
      </Stack.Protected>
    </Stack>
  );
}

const homeIcon = "M3 11l9-8 9 8M5 10v10h14V10";
const riskIcon = "M12 4L2 20h20L12 4zM12 10v4M12 17v.01";

function TabIcon({
  focused,
  color,
  size,
  path,
}: {
  focused: boolean;
  color: ColorValue;
  size: number;
  path: string;
}) {
  const tint = focused ? colors.accent : color;
  return (
    <View
      testID="tab-icon"
      style={{ color: tint } as ViewStyle & { color: ColorValue }}
    >
      <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <Path
          d={path}
          stroke={tint}
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </Svg>
    </View>
  );
}

export function ManagerTabs() {
  const { status, signOut } = useSession();
  if (status !== "authenticated" && status !== "offline") {
    return <SessionEntry />;
  }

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
        tabBarActiveTintColor: colors["on-primary"],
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
        options={{
          title: "Início",
          tabBarAccessibilityLabel: "Início",
          tabBarIcon: (props) => <TabIcon {...props} path={homeIcon} />,
        }}
      />
      <Tabs.Screen
        name="clientes-em-risco"
        options={{
          title: "Clientes em risco",
          tabBarAccessibilityLabel: "Clientes em risco",
          tabBarIcon: (props) => <TabIcon {...props} path={riskIcon} />,
        }}
      />
    </Tabs>
  );
}
