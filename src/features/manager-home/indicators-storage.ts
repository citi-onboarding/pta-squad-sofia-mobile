import AsyncStorage from "@react-native-async-storage/async-storage";

/** Device storage behind the indicator cache. */
export type KeyValueStorage = {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
  removeItem(key: string): Promise<void>;
};

export const indicatorsStorage: KeyValueStorage = AsyncStorage;
