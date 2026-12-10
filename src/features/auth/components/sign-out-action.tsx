import { useState } from "react";
import { Modal, Pressable, Text, View } from "react-native";

import { Button } from "@/shared/components";
import { colors, radius } from "@/styles/tokens";

export function SignOutAction({
  signOut,
  accountInitial,
}: {
  signOut(): Promise<void>;
  accountInitial?: string;
}) {
  const [panel, setPanel] = useState<"account" | "confirmation" | null>(null);
  const cancel = () => setPanel(null);

  function confirm() {
    cancel();
    void signOut().catch(() => {});
  }

  return (
    <>
      {accountInitial ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Conta"
          accessibilityState={{ expanded: panel === "account" }}
          className="items-center justify-center"
          style={{
            minHeight: 44,
            minWidth: 44,
            backgroundColor: colors.surface,
            borderRadius: parseFloat(radius.pill),
          }}
          onPress={() => setPanel("account")}
        >
          <Text className="font-semibold text-primary">
            {accountInitial.toUpperCase()}
          </Text>
        </Pressable>
      ) : (
        <Button
          label="Sair"
          variant="ghost"
          onPress={() => setPanel("confirmation")}
        />
      )}
      <Modal
        visible={panel !== null}
        transparent
        onRequestClose={cancel}
        animationType="none"
      >
        {panel === "account" ? (
          <View className="flex-1 items-center px-6 pt-16">
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Fechar menu da conta"
              className="absolute inset-0"
              onPress={cancel}
            />
            <View className="w-full max-w-[400px] items-end">
              <View
                accessible
                role="dialog"
                accessibilityLabel="Menu da conta"
                accessibilityViewIsModal
                className="w-36 rounded-lg bg-surface p-2 shadow-lg"
              >
                <Button
                  label="Sair"
                  variant="ghost"
                  onPress={() => setPanel("confirmation")}
                />
              </View>
            </View>
          </View>
        ) : panel === "confirmation" ? (
          <View
            className="flex-1 items-center justify-center px-6"
            style={{ backgroundColor: colors.scrim }}
          >
            <View
              accessible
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
        ) : null}
      </Modal>
    </>
  );
}
