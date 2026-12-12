import NetInfo from "@react-native-community/netinfo";

/** Device connectivity. */
export const connectivity = {
  /** Reports the current state and every change. Returns the unsubscribe. */
  subscribe(listener: (online: boolean) => void): () => void {
    // Unknown (null) counts as online: a failing request settles it.
    return NetInfo.addEventListener((state) =>
      listener(
        state.isConnected !== false && state.isInternetReachable !== false,
      ),
    );
  },
};
