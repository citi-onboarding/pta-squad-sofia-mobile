import { Stack, Tabs } from "expo-router";
import { type Ref } from "react";
import { type ColorValue, Pressable, View, type ViewStyle } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Path } from "react-native-svg";

import { NoticesProvider, useNoticeCount } from "@/features/manager-notices";
import { useOnline } from "@/shared/hooks/use-online";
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

const homeIcon = "M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z";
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
  const session = useSession();
  const online = useOnline();
  const { status } = session;
  if (status !== "authenticated" && status !== "offline") {
    return <SessionEntry />;
  }

  return (
    <NoticesProvider
      key={status === "authenticated" ? session.user.id : "offline"}
      online={online && status === "authenticated"}
      request={session.request}
    >
      <NoticeTabs />
    </NoticesProvider>
  );
}
function NoticeTabs() {
  const count = useNoticeCount();
  const { bottom } = useSafeAreaInsets();
  return (
    <Tabs
      initialRouteName="inicio"
      backBehavior="initialRoute"
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.rule,
          height: 62 + bottom,
        },
        tabBarLabelPosition: "below-icon",
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.muted,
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
      <Tabs.Screen
        name="avisos"
        options={{
          title: "Avisos",
          tabBarAccessibilityLabel: count
            ? `Avisos, ${count} ativos`
            : "Avisos",
          tabBarBadge: count || undefined,
          tabBarBadgeStyle: {
            backgroundColor: colors.primary,
            color: colors.surface,
          },
          tabBarIcon: (props) => (
            <TabIcon
              {...props}
              size={22}
              path="M4 17h16l-2-3v-4a6 6 0 0 0-12 0v4zM10 20a2 2 0 0 0 4 0"
            />
          ),
        }}
      />
    </Tabs>
  );
}
