import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";

const refreshTokenKey = "distrilux.refreshToken";

export const sessionStore = {
  async getRefreshToken(): Promise<string | null> {
    if (Platform.OS === "web") {
      return globalThis.localStorage.getItem(refreshTokenKey);
    }

    return SecureStore.getItemAsync(refreshTokenKey);
  },

  async setRefreshToken(token: string): Promise<void> {
    if (Platform.OS === "web") {
      globalThis.localStorage.setItem(refreshTokenKey, token);
      return;
    }

    await SecureStore.setItemAsync(refreshTokenKey, token);
  },

  async clearRefreshToken(): Promise<void> {
    if (Platform.OS === "web") {
      globalThis.localStorage.removeItem(refreshTokenKey);
      return;
    }

    await SecureStore.deleteItemAsync(refreshTokenKey);
  },
};
