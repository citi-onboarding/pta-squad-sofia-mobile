import { Stack, Tabs } from "expo-router";
import { type Ref } from "react";
import {
  type ColorValue,
  Image,
  Pressable,
  View,
  type ViewStyle,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Svg, { Path } from "react-native-svg";

import logo from "@/assets/images/distrilux-logo-on-dark.png";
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

function ManagerHeader({
  firstName,
  signOut,
}: {
  firstName?: string;
  signOut(): Promise<void>;
}) {
  return (
    <SafeAreaView
      edges={["top", "left", "right"]}
      className="border-b border-rule bg-surface"
    >
      <View className="flex-row items-center justify-between gap-2 px-[22px] py-1.5">
        <Image
          source={logo}
          accessibilityLabel="DistriLux"
          accessibilityRole="image"
          style={{ width: 112, height: 24, tintColor: colors.primary }}
          resizeMode="contain"
        />
        <SignOutAction
          accountInitial={firstName?.[0] ?? "G"}
          signOut={signOut}
        />
      </View>
    </SafeAreaView>
  );
}

export function ManagerTabs() {
  const session = useSession();
  const { status, signOut } = session;
  if (status !== "authenticated" && status !== "offline") {
    return <SessionEntry />;
  }

  return (
    <Tabs
      initialRouteName="inicio"
      backBehavior="initialRoute"
      screenOptions={{
        header: () => (
          <ManagerHeader
            firstName={
              status === "authenticated"
                ? session.user.name.trim().split(/\s+/)[0]
                : undefined
            }
            signOut={signOut}
          />
        ),
        tabBarStyle: {
          backgroundColor: colors.primary,
          borderTopColor: colors.rule,
        },
        tabBarLabelPosition: "below-icon",
        tabBarActiveTintColor: colors["on-primary"],
        tabBarInactiveTintColor: colors["on-primary-muted"],
        tabBarLabelStyle: { fontFamily: fontFamily.semibold[0], fontSize: 12 },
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
          tabBarIcon: (props) => (
            <TabIcon {...props} size={22} path={homeIcon} />
          ),
        }}
      />
      <Tabs.Screen
        name="clientes-em-risco"
        options={{
          title: "Clientes em risco",
          tabBarAccessibilityLabel: "Clientes em risco",
          tabBarIcon: (props) => (
            <TabIcon {...props} size={22} path={riskIcon} />
          ),
        }}
      />
    </Tabs>
  );
}
