import { useState } from "react";
import { Modal, Pressable, Text, View } from "react-native";

import { Button } from "@/shared/components";
import { colors } from "@/styles/tokens";

export function SignOutAction({
  signOut,
  accountInitial,
}: {
  signOut(): Promise<void>;
  accountInitial?: string;
}) {
  const [confirming, setConfirming] = useState(false);
  const cancel = () => setConfirming(false);

  function confirm() {
    cancel();
    void signOut().catch(() => {});
  }

  return (
    <>
      {accountInitial && (
        <View className="flex-row items-center gap-1">
          {!confirming && (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Sair"
              className="items-center justify-center rounded-pill bg-surface px-3"
              style={{ minHeight: 44, minWidth: 44 }}
              onPress={() => setConfirming(true)}
            >
              <Text className="font-semibold text-sm text-primary">Sair</Text>
            </Pressable>
          )}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Conta"
            className="items-center justify-center rounded-pill bg-primary"
            style={{ minHeight: 44, minWidth: 44 }}
            onPress={() => setConfirming(true)}
          >
            <Text className="font-semibold text-on-primary">
              {accountInitial.toUpperCase()}
            </Text>
          </Pressable>
        </View>
      )}
      {!accountInitial && (
        <Button
          label="Sair"
          variant="ghost"
          onPress={() => setConfirming(true)}
        />
      )}
      <Modal
        visible={confirming}
        transparent
        onRequestClose={cancel}
        animationType="none"
      >
        <View
          className="flex-1 items-center justify-center px-6"
          style={{ backgroundColor: colors.scrim }}
        >
          <View
            testID="sign-out-confirmation"
            role="dialog"
            accessibilityLabel="Sair do app?"
            accessibilityViewIsModal
            className="w-full max-w-[400px] gap-4 rounded-lg bg-surface p-6"
          >
            <Text
              accessibilityRole="header"
              className="font-display text-2xl text-primary"
            >
              Sair do app?
            </Text>
            <Button
              label="Continuar no app"
              variant="secondary"
              onPress={cancel}
            />
            <Button label="Sair" onPress={confirm} />
          </View>
        </View>
      </Modal>
    </>
  );
}
