import { Image, Platform, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import logo from "@/assets/images/distrilux-logo-on-dark.png";
import { SignOutAction } from "@/features/auth";
import { colors, radius } from "@/styles/tokens";
import { useSession } from "./session-provider";

export function ManagerHeader({
  home = false,
  title,
}: {
  home?: boolean;
  title?: string;
}) {
  const session = useSession();
  const names =
    session.status === "authenticated"
      ? session.user.name.trim().split(/\s+/).filter(Boolean)
      : [];
  const initials = names
    .slice(0, 2)
    .map((name) => Array.from(name)[0])
    .join("");
  return (
    <SafeAreaView
      testID="manager-header"
      edges={["top", "left", "right"]}
      className="overflow-hidden"
      style={{ backgroundColor: colors.primary }}
    >
      <View
        testID="manager-header-accent"
        aria-hidden
        className="absolute -right-[60px] -top-[50px] h-[156px] w-[156px]"
        style={{
          pointerEvents: "none",
          backgroundColor: colors.accent,
          borderRadius: parseFloat(radius.pill),
        }}
      />
      <View className="gap-1.5 px-5 pb-4 pt-2">
        <View className="flex-row items-center justify-between">
          <Image
            source={logo}
            accessibilityLabel="DistriLux"
            accessibilityRole="image"
            style={{
              width: 96,
              height: 20,
              tintColor:
                Platform.OS === "web" ? undefined : colors["on-primary"],
            }}
            resizeMode="contain"
          />
          <SignOutAction
            accountInitial={initials || "•"}
            signOut={session.signOut}
          />
        </View>
        {home && names[0] && (
          <Text className="font-sans text-sm text-on-primary-muted">
            {`Olá, ${names[0]}`}
          </Text>
        )}
        <Text
          accessibilityRole="header"
          className="font-display text-[28px] leading-[32px]"
          style={{ color: colors["on-primary"] }}
        >
          {title ?? (home ? "Esta semana" : "Clientes em risco")}
        </Text>
      </View>
    </SafeAreaView>
  );
}
