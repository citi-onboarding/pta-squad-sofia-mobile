import { useContext, useEffect, useState, type ReactNode } from "react";
import {
  AccessibilityInfo,
  Animated,
  Easing,
  Pressable,
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import tokens, { colors } from "@/styles/tokens";
import { OpeningLifetime } from "@/shared/opening-lifetime";
import logo from "@/assets/images/distrilux-logo-on-dark.png";
import { Banner, Button, TextField } from "@/shared/components";

import { SignInArtwork, SignInFooter } from "../drawing/sign-in-artwork";
import { SignOutAction } from "./sign-out-action";

type SignInEntryProps = {
  status:
    | "restoring"
    | "signedOut"
    | "offline"
    | "retryable"
    | "expired"
    | "restricted"
    | "authenticated";
  submitSignIn(email: string, password: string): Promise<boolean>;
  signInPending: boolean;
  signInFeedback: string | undefined;
  signOut(): Promise<void>;
  retryRestoration(): Promise<void>;
  dismissRestriction(): void;
};

function EntryPanel({
  children,
  signedOut,
}: {
  children: ReactNode;
  signedOut: boolean;
}) {
  const seen = useContext(OpeningLifetime);
  const [brandReady, setBrandReady] = useState(Platform.OS !== "web");
  const [opening, setOpening] = useState(false);
  const [progress] = useState(() => new Animated.Value(0));
  const [frame, setFrame] = useState({ width: 390, height: 844 });
  useEffect(() => {
    if (!signedOut || seen.current) return;
    let active = true;
    const begin = (reduced: boolean) => {
      if (!active) return;
      seen.current = true;
      if (reduced === false) setOpening(true);
    };
    AccessibilityInfo.isReduceMotionEnabled()?.then(begin, () => begin(true));
    return () => {
      active = false;
    };
  }, [signedOut, seen]);
  useEffect(() => {
    if (!opening || !brandReady) return;
    const animation = Animated.timing(progress, {
      toValue: 1,
      duration: 2500,
      easing: Easing.linear,
      useNativeDriver: false,
    });
    animation.start();
    const stop = () => setOpening(false);
    const subscription = AccessibilityInfo.addEventListener(
      "reduceMotionChanged",
      (value) => {
        if (value) stop();
      },
    );
    const timer = setTimeout(stop, 2500);
    return () => {
      clearTimeout(timer);
      animation.stop();
      subscription.remove();
    };
  }, [brandReady, opening, progress]);
  const tween = (inputRange: number[], outputRange: number[]) =>
    progress.interpolate({ inputRange, outputRange, extrapolate: "clamp" });
  const band = Math.round(frame.height * 0.31);
  const wordWidth = frame.width * 0.87;
  const showing = opening && signedOut;
  return (
    <SafeAreaView
      className="flex-1 bg-primary"
      edges={["top", "left", "right"]}
    >
      <KeyboardAvoidingView
        onLayout={({ nativeEvent: { layout } }) =>
          setFrame({ width: layout.width, height: layout.height })
        }
        className="flex-1 bg-background"
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          accessibilityElementsHidden={showing}
          importantForAccessibility={showing ? "no-hide-descendants" : "auto"}
          aria-hidden={showing}
          pointerEvents={showing ? "none" : "auto"}
          keyboardShouldPersistTaps="handled"
          contentContainerClassName="grow"
        >
          <View style={{ height: band }} className="overflow-hidden bg-primary">
            <SignInArtwork />
            <Image
              source={logo}
              accessibilityLabel="DistriLux"
              accessibilityRole="image"
              style={{
                position: "absolute",
                left: 24,
                top: 16,
                width: 125,
                height: 26,
              }}
              resizeMode="contain"
            />
          </View>
          <View className="mx-auto w-full max-w-[440px] flex-1 gap-2 px-6 pb-4 pt-4">
            {children}
          </View>
          <SignInFooter />
        </ScrollView>
        {showing && (
          <View
            style={{
              position: "absolute",
              top: 0,
              left: 0,
              width: frame.width,
              height: frame.height,
              overflow: "hidden",
            }}
          >
            <Animated.View
              style={{
                position: "absolute",
                top: 0,
                left: 0,
                width: frame.width,
                height: frame.height,
                backgroundColor: colors.primary,
                opacity: tween([0.83, 0.98], [1, 0]),
                transform: [
                  { translateY: tween([0.68, 0.93], [0, band - frame.height]) },
                ],
              }}
            />
            <Animated.View
              style={{
                position: "absolute",
                top: 0,
                left: 0,
                width: frame.width,
                height: band,
                opacity: tween([0.22, 0.46, 0.92, 1], [0, 1, 1, 0]),
                transform: [
                  { translateX: tween([0.3, 0.85], [-frame.width * 0.39, 0]) },
                  {
                    translateY: tween(
                      [0.3, 0.85],
                      [(frame.height - band) / 2, 0],
                    ),
                  },
                  { scale: tween([0.22, 0.38, 0.85], [0.22, 0.3, 1]) },
                ],
              }}
            >
              <SignInArtwork openingProgress={progress} />
            </Animated.View>
            <View
              aria-label="DistriLux"
              accessibilityRole="image"
              style={{
                position: "absolute",
                left: (frame.width - wordWidth) / 2,
                top: (frame.height - (wordWidth * 150) / 720) / 2,
                width: wordWidth,
                height: (wordWidth * 150) / 720,
              }}
            >
              {Array.from({ length: 9 }, (_, i) => {
                const left = i * wordWidth * 0.028;
                const width =
                  i === 8 ? wordWidth - left : wordWidth * 0.028 + 0.3;
                return (
                  <Animated.View
                    key={i}
                    style={{
                      position: "absolute",
                      left,
                      width,
                      top: 0,
                      height: (wordWidth * 150) / 720,
                      overflow: "hidden",
                      opacity: tween(
                        i === 8 ? [0.22, 0.38] : [0.3, 0.46],
                        [1, 0],
                      ),
                      transform: [
                        {
                          translateY: tween(
                            [0.22, 0.41],
                            [0, i === 8 ? 0 : (i % 2 ? 1 : -1) * 7],
                          ),
                        },
                      ],
                    }}
                  >
                    <Image
                      aria-hidden
                      onLoad={() => setBrandReady(true)}
                      onError={() => setOpening(false)}
                      source={logo}
                      resizeMode="contain"
                      style={{
                        position: "absolute",
                        top: 0,
                        left: -left,
                        width: wordWidth,
                        height: (wordWidth * 150) / 720,
                      }}
                    />
                  </Animated.View>
                );
              })}
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Pular"
              onPress={() => setOpening(false)}
              className="absolute bottom-4 right-4 min-h-[44px] justify-center px-3"
            >
              <Text className="font-semibold text-on-primary">Pular</Text>
            </Pressable>
          </View>
        )}
        <SafeAreaView edges={["bottom"]} />
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function SessionNotice({
  status,
  retryRestoration,
  dismissRestriction,
  signOut,
}: Pick<
  SignInEntryProps,
  "status" | "retryRestoration" | "dismissRestriction" | "signOut"
>) {
  if (status === "restricted") {
    return (
      <>
        <Text
          accessibilityRole="header"
          className="font-display text-2xl text-primary"
        >
          Sem acesso
        </Text>
        <Banner
          message="O app é só da gerência. Use o portal no computador."
          tone="error"
        />
        <Button label="Sair" onPress={dismissRestriction} />
      </>
    );
  }
  if (status === "restoring") {
    return <Banner message="Verificando sua sessão…" tone="status" />;
  }

  return (
    <>
      {status === "offline" && (
        <Text
          accessibilityRole="header"
          className="font-display text-2xl text-primary"
        >
          Início
        </Text>
      )}
      <Banner
        message={
          status === "offline"
            ? "Sem conexão. Confira a internet e tente de novo."
            : "Não foi possível verificar sua sessão. Tente novamente."
        }
        tone="error"
      />
      <Button
        label="Tentar novamente"
        onPress={() => void retryRestoration()}
      />
      <SignOutAction signOut={signOut} />
    </>
  );
}

export function SignInEntry({
  status,
  submitSignIn,
  signInPending: pending,
  signInFeedback: feedback,
  signOut,
  retryRestoration,
  dismissRestriction,
}: SignInEntryProps) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [visible, setVisible] = useState(false);
  const valid =
    email.trim().length > 0 && password.length > 0 && password.length <= 256;

  async function handleSubmit() {
    if (valid && (await submitSignIn(email, password))) setPassword("");
  }

  if (status === "authenticated") return null;

  const formVisible = status === "signedOut" || status === "expired";
  return (
    <EntryPanel signedOut={status === "signedOut"}>
      {formVisible ? (
        <>
          <Text className="font-semibold text-sm uppercase tracking-[3px] text-muted">
            DistriLux
          </Text>
          <Text
            className="font-display text-primary"
            style={{
              ...tokens.typography["display-mobile"],
              fontSize: 28,
              lineHeight: 36,
            }}
            numberOfLines={1}
            adjustsFontSizeToFit
          >
            Portal de pedidos
          </Text>
          <Text
            accessibilityRole="header"
            className="font-display text-2xl text-primary"
          >
            Entrar
          </Text>
          <Text className="font-sans text-base text-muted">
            Use o e-mail e a senha da DistriLux.
          </Text>
          {feedback ? (
            <Banner message={feedback} tone="error" />
          ) : status === "expired" ? (
            <Banner message="Sua sessão expirou. Entre de novo." tone="error" />
          ) : null}
          <View className="gap-2 border-l border-rule pl-3">
            <TextField
              caption="E-mail de trabalho"
              label="E-mail"
              autoCapitalize="none"
              autoComplete="email"
              keyboardType="email-address"
              editable={!pending}
              value={email}
              onChangeText={setEmail}
            />
            <View>
              <TextField
                label="Senha"
                autoCapitalize="none"
                autoComplete="current-password"
                maxLength={256}
                trailingSpace
                secureTextEntry={!visible}
                returnKeyType="go"
                editable={!pending}
                value={password}
                onChangeText={setPassword}
                onSubmitEditing={() => void handleSubmit()}
              />
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={visible ? "Ocultar senha" : "Mostrar senha"}
                onPress={() => setVisible(!visible)}
                className="absolute bottom-0 right-2 h-[50px] justify-center px-2"
              >
                <Text className="font-semibold text-primary">
                  {visible ? "Ocultar" : "Mostrar"}
                </Text>
              </Pressable>
            </View>
            <Button
              portal
              label="Entrar"
              disabled={!valid}
              loading={pending}
              onPress={() => void handleSubmit()}
            />
          </View>
        </>
      ) : (
        <SessionNotice
          status={status}
          retryRestoration={retryRestoration}
          dismissRestriction={dismissRestriction}
          signOut={signOut}
        />
      )}
    </EntryPanel>
  );
}
