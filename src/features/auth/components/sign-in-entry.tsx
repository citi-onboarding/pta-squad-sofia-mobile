import { useState, type ReactNode } from "react";
import {
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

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

function EntryPanel({ children }: { children: ReactNode }) {
  return (
    <SafeAreaView
      className="flex-1 bg-primary"
      edges={["top", "left", "right"]}
    >
      <KeyboardAvoidingView
        className="flex-1 bg-background"
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerClassName="grow"
        >
          <View className="h-[260px] overflow-hidden bg-primary">
            <SignInArtwork />
            <Image
              source={logo}
              accessibilityLabel="DistriLux"
              accessibilityRole="image"
              className="absolute left-6 top-6 h-[26px] w-[125px]"
              resizeMode="contain"
            />
          </View>
          <View className="mx-auto w-full max-w-[440px] flex-1 gap-4 px-6 pb-8 pt-6">
            {children}
          </View>
          <SignInFooter />
        </ScrollView>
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
  const valid =
    email.trim().length > 0 && password.length > 0 && password.length <= 256;

  async function handleSubmit() {
    if (valid && (await submitSignIn(email, password))) setPassword("");
  }

  if (status === "authenticated") return null;

  const formVisible = status === "signedOut" || status === "expired";
  return (
    <EntryPanel>
      {formVisible ? (
        <>
          <Text className="font-semibold text-sm uppercase text-muted">
            DistriLux
          </Text>
          <Text className="font-display text-display-mobile text-primary">
            Portal{"\n"}
            <Text>{"    "}de pedidos</Text>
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
          <TextField
            label="E-mail"
            autoCapitalize="none"
            autoComplete="email"
            keyboardType="email-address"
            editable={!pending}
            value={email}
            onChangeText={setEmail}
          />
          <TextField
            label="Senha"
            autoCapitalize="none"
            autoComplete="current-password"
            maxLength={256}
            secureTextEntry
            returnKeyType="go"
            editable={!pending}
            value={password}
            onChangeText={setPassword}
            onSubmitEditing={() => void handleSubmit()}
          />
          <Button
            label="Entrar"
            disabled={!valid}
            loading={pending}
            onPress={() => void handleSubmit()}
          />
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
