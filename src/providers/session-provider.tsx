import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { Platform } from "react-native";

import {
  authService,
  type AuthSession,
  type AuthUser,
  useSignIn,
} from "@/features/auth";
import { HttpError, httpClient, type RequestOptions } from "@/services/http";
import { sessionStore } from "@/services/session";

type SignedOutState = {
  status:
    | "restoring"
    | "signedOut"
    | "offline"
    | "retryable"
    | "expired"
    | "restricted";
};

type ManagerCredentials = {
  accessToken: string;
  refreshToken: string;
  user: AuthUser;
};

type ActiveSession = {
  credentials: ManagerCredentials;
  renewal?: Promise<void>;
  renewalResponse?: Promise<AuthSession>;
  pendingWrite?: Promise<void>;
};

type RestorationState =
  SignedOutState | { status: "authenticated"; credentials: ManagerCredentials };

type SessionState =
  | SignedOutState
  | { status: "authenticated"; accessToken: string; user: AuthUser };

type SessionContextValue = SessionState & {
  submitSignIn(email: string, password: string): Promise<boolean>;
  signInPending: boolean;
  signInFeedback: string | undefined;
  signOut(): Promise<void>;
  dismissRestriction(): void;
  retryRestoration(): Promise<void>;
  request<T>(path: string, options?: RequestOptions): Promise<T>;
};

const SessionContext = createContext<SessionContextValue | null>(null);

async function rejectSession(
  refreshToken: string,
): Promise<{ status: "restricted" }> {
  await sessionStore.clearRefreshToken();
  void authService.logout(refreshToken).catch(() => {});
  return { status: "restricted" };
}

async function restoreSession(): Promise<RestorationState> {
  const savedToken = await sessionStore.getRefreshToken();
  if (savedToken === null) return { status: "signedOut" };

  let renewed;
  try {
    renewed = await authService.refresh(savedToken);
  } catch (error) {
    if (error instanceof HttpError && error.status === 401) {
      await sessionStore.clearRefreshToken();
      return { status: "expired" };
    }
    if (
      (Platform.OS === "android" || Platform.OS === "ios") &&
      error instanceof HttpError &&
      error.isNetworkError &&
      !error.isTimeout
    ) {
      return { status: "offline" };
    }
    return { status: "retryable" };
  }

  if (renewed.user.role !== "SALES_MANAGER") {
    return rejectSession(renewed.refreshToken);
  }

  await sessionStore.setRefreshToken(renewed.refreshToken);
  const user = await authService.me(renewed.accessToken);
  if (user.role !== "SALES_MANAGER") {
    return rejectSession(renewed.refreshToken);
  }

  return {
    status: "authenticated",
    credentials: {
      accessToken: renewed.accessToken,
      refreshToken: renewed.refreshToken,
      user,
    },
  };
}

export function SessionProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<SessionState>({ status: "restoring" });
  const restoring = useRef(false);
  const signingIn = useRef(false);
  const activeSession = useRef<ActiveSession | null>(null);
  const localSignOut = useRef<Promise<string | null> | null>(null);

  const publishSession = useCallback((credentials: ManagerCredentials) => {
    setState({
      status: "authenticated",
      accessToken: credentials.accessToken,
      user: credentials.user,
    });
  }, []);

  const runRestoration = useCallback(async () => {
    if (restoring.current) return;
    restoring.current = true;
    try {
      const restored = await restoreSession();
      if (restored.status === "authenticated") {
        activeSession.current = { credentials: restored.credentials };
        publishSession(restored.credentials);
      } else {
        setState(restored);
      }
    } catch {
      setState({ status: "retryable" });
    } finally {
      restoring.current = false;
    }
  }, [publishSession]);

  const retryRestoration = useCallback(async () => {
    if (restoring.current || activeSession.current) return;
    setState({ status: "restoring" });
    await runRestoration();
  }, [runRestoration]);

  useEffect(() => {
    void Promise.resolve().then(runRestoration);
  }, [runRestoration]);

  const signIn = useCallback(
    async (email: string, password: string) => {
      await localSignOut.current;
      if (restoring.current || signingIn.current || activeSession.current) {
        throw new Error("Sign-in is unavailable for the current session.");
      }
      signingIn.current = true;
      try {
        const issued = await authService.login(email, password);
        if (issued.user.role !== "SALES_MANAGER") {
          setState(await rejectSession(issued.refreshToken));
          return;
        }
        await sessionStore.setRefreshToken(issued.refreshToken);
        activeSession.current = { credentials: issued };
        publishSession(issued);
      } finally {
        signingIn.current = false;
      }
    },
    [publishSession],
  );
  const { submit, pending, feedback } = useSignIn(signIn);

  const signOut = useCallback(async () => {
    if (localSignOut.current || restoring.current || signingIn.current) return;

    const ending = activeSession.current;
    const pendingRenewal = ending?.renewalResponse;
    activeSession.current = null;
    setState({ status: "signedOut" });

    const cleanup = (async () => {
      if (ending?.pendingWrite) await ending.pendingWrite.catch(() => {});
      const token =
        ending?.credentials.refreshToken ??
        (await sessionStore.getRefreshToken());
      await sessionStore.clearRefreshToken();
      return token;
    })();
    localSignOut.current = cleanup;

    void cleanup
      .then(async (lastToken) => {
        const issued = await pendingRenewal?.catch(() => undefined);
        const refreshToken = issued?.refreshToken ?? lastToken;
        if (refreshToken) await authService.logout(refreshToken);
      })
      .catch(() => {});

    try {
      await cleanup;
    } finally {
      localSignOut.current = null;
    }
  }, []);

  const dismissRestriction = useCallback(() => {
    setState((current) =>
      current.status === "restricted" ? { status: "signedOut" } : current,
    );
  }, []);

  const renewSession = useCallback(
    async (session: ActiveSession) => {
      let renewed;
      try {
        session.renewalResponse = authService.refresh(
          session.credentials.refreshToken,
        );
        renewed = await session.renewalResponse;
      } catch (error) {
        if (
          activeSession.current === session &&
          error instanceof HttpError &&
          error.status === 401
        ) {
          activeSession.current = null;
          setState({ status: "expired" });
          await sessionStore.clearRefreshToken();
        }
        throw error;
      }

      if (activeSession.current !== session) return;
      if (renewed.user.role !== "SALES_MANAGER") {
        activeSession.current = null;
        setState({ status: "restricted" });
        await sessionStore.clearRefreshToken();
        void authService.logout(renewed.refreshToken).catch(() => {});
        throw new Error("Manager access is required.");
      }

      session.pendingWrite = sessionStore.setRefreshToken(renewed.refreshToken);
      try {
        await session.pendingWrite;
      } finally {
        session.pendingWrite = undefined;
      }
      if (activeSession.current !== session) return;
      session.credentials = renewed;
      publishSession(renewed);
    },
    [publishSession],
  );

  const request = useCallback(
    async <T,>(path: string, options?: RequestOptions): Promise<T> => {
      if (
        !path.startsWith("/") ||
        path.startsWith("//") ||
        path.startsWith("/\\")
      ) {
        throw new Error(
          "Authenticated requests require a relative portal path.",
        );
      }

      const session = activeSession.current;
      if (session === null) throw new Error("No active manager session.");

      const headers = Object.fromEntries(
        Object.entries(options?.headers ?? {}).filter(
          ([name]) => name.toLowerCase() !== "authorization",
        ),
      );
      const send = async (accessToken: string) => {
        const response = await httpClient.request<T>(path, {
          ...options,
          headers: { ...headers, Authorization: `Bearer ${accessToken}` },
        });
        if (activeSession.current !== session) {
          throw new Error("The manager session has ended.");
        }
        return response;
      };

      const credentials = session.credentials;
      try {
        return await send(credentials.accessToken);
      } catch (error) {
        if (
          activeSession.current !== session ||
          !(error instanceof HttpError) ||
          error.status !== 401
        ) {
          throw error;
        }
      }

      if (session.credentials === credentials) {
        session.renewal ??= renewSession(session).finally(() => {
          session.renewal = undefined;
          session.renewalResponse = undefined;
        });
        await session.renewal;
      }

      if (activeSession.current !== session) {
        throw new Error("The manager session has ended.");
      }
      return send(session.credentials.accessToken);
    },
    [renewSession],
  );

  return (
    <SessionContext.Provider
      value={{
        ...state,
        submitSignIn: submit,
        signInPending: pending,
        signInFeedback: feedback,
        signOut,
        dismissRestriction,
        retryRestoration,
        request,
      }}
    >
      {children}
    </SessionContext.Provider>
  );
}

export function useSession(): SessionContextValue {
  const session = useContext(SessionContext);
  if (session === null) {
    throw new Error("useSession must be used inside SessionProvider.");
  }
  return session;
}
