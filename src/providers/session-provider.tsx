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
import { indicatorsCache } from "@/features/manager-home";
import { HttpError, httpClient, type RequestOptions } from "@/services/http";
import { sessionStore } from "@/services/session";
import { useOnline } from "@/shared/hooks/use-online";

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

// A failed removal must never keep a session or its token alive.
function forgetIndicators(): Promise<void> {
  return indicatorsCache.clear().catch(() => {});
}

type PendingCleanup = (
  removal: Promise<void>,
  forgotten: Promise<void>,
) => Promise<void>;
type MemoryToken = { current: string | null };

async function rejectSession(
  trackCleanup: PendingCleanup,
  refreshToken: string,
): Promise<{ status: "restricted" }> {
  const forgotten = forgetIndicators();
  const cleanup = trackCleanup(sessionStore.clearRefreshToken(), forgotten);
  void authService.logout(refreshToken).catch(() => {});
  await cleanup;
  return { status: "restricted" };
}

async function restoreSession(
  memory: MemoryToken,
  trackCleanup: PendingCleanup,
): Promise<RestorationState> {
  const savedToken = memory.current ?? (await sessionStore.getRefreshToken());
  if (savedToken === null) return { status: "signedOut" };

  let renewed;
  try {
    renewed = await authService.refresh(savedToken);
  } catch (error) {
    if (error instanceof HttpError && error.status === 401) {
      const forgotten = forgetIndicators();
      await trackCleanup(sessionStore.clearRefreshToken(), forgotten);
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
    return rejectSession(trackCleanup, renewed.refreshToken);
  }

  memory.current = renewed.refreshToken;
  await sessionStore.setRefreshToken(renewed.refreshToken).catch(() => {});
  const user = await authService.me(renewed.accessToken);
  if (user.role !== "SALES_MANAGER") {
    return rejectSession(trackCleanup, renewed.refreshToken);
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
  const localSignOut = useRef<Promise<void> | null>(null);

  const memory = useRef<string | null>(null);
  const trackCleanup = useCallback<PendingCleanup>((removal, forgotten) => {
    memory.current = null;
    const cleanup = Promise.allSettled([removal, forgotten]).then(
      () => removal,
    );
    localSignOut.current = cleanup;
    // Keep failed cleanup as a barrier to subsequent sign-in.
    void cleanup.then(
      () => {
        if (localSignOut.current === cleanup) localSignOut.current = null;
      },
      () => {},
    );
    return cleanup;
  }, []);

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
      await localSignOut.current;
      const restored = await restoreSession(memory, trackCleanup);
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
  }, [publishSession, trackCleanup]);

  // Verifies an offline session without taking its content off the screen.
  const revalidation = useRef<Promise<void> | null>(null);
  const revalidate = useCallback(async () => {
    if (restoring.current || activeSession.current) return;
    restoring.current = true;
    try {
      await localSignOut.current;
      const restored = await restoreSession(memory, trackCleanup);
      if (restored.status === "authenticated") {
        activeSession.current = { credentials: restored.credentials };
        publishSession(restored.credentials);
      } else if (restored.status !== "retryable") {
        setState(restored);
      }
    } catch {
      // Temporary: stay offline until the next reconnection.
    } finally {
      restoring.current = false;
    }
  }, [publishSession, trackCleanup]);

  const online = useOnline();
  const wasOnline = useRef(online);
  useEffect(() => {
    const reconnected = online && !wasOnline.current;
    wasOnline.current = online;
    if (reconnected && state.status === "offline") {
      revalidation.current = revalidate().finally(() => {
        revalidation.current = null;
      });
    }
  }, [online, revalidate, state.status]);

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
        // Fail closed: no new session while earlier numbers may still be saved.
        await indicatorsCache.clear();
        const issued = await authService.login(email, password);
        if (issued.user.role !== "SALES_MANAGER") {
          setState(await rejectSession(trackCleanup, issued.refreshToken));
          return;
        }
        memory.current = issued.refreshToken;
        await sessionStore.setRefreshToken(issued.refreshToken).catch(() => {});
        activeSession.current = { credentials: issued };
        publishSession(issued);
      } finally {
        signingIn.current = false;
      }
    },
    [publishSession, trackCleanup],
  );
  const { submit, pending, feedback } = useSignIn(signIn);

  const signOut = useCallback(async () => {
    // A verification in flight would restore the session after the sign-out.
    if (revalidation.current) await revalidation.current;
    if (localSignOut.current || restoring.current || signingIn.current) return;

    const ending = activeSession.current;
    const pendingRenewal = ending?.renewalResponse;
    activeSession.current = null;
    setState({ status: "signedOut" });

    // Each step is attempted even if another one fails.
    const forgotten = forgetIndicators();
    const lastToken = (async () => {
      if (ending?.pendingWrite) await ending.pendingWrite.catch(() => {});
      return (
        ending?.credentials.refreshToken ??
        memory.current ??
        (await sessionStore.getRefreshToken())
      );
    })().catch(() => null);
    const removal = lastToken.then(() => sessionStore.clearRefreshToken());
    const cleanup = trackCleanup(removal, forgotten);

    // Revocation waits for the token removal, not for the indicator storage.
    void removal
      .catch(() => {})
      .then(async () => {
        const issued = await pendingRenewal?.catch(() => undefined);
        const refreshToken = issued?.refreshToken ?? (await lastToken);
        if (refreshToken) await authService.logout(refreshToken);
      })
      .catch(() => {});

    await cleanup;
  }, [trackCleanup]);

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
          const forgotten = forgetIndicators();
          setState({ status: "expired" });
          await trackCleanup(sessionStore.clearRefreshToken(), forgotten);
        }
        throw error;
      }

      if (activeSession.current !== session) return;
      if (renewed.user.role !== "SALES_MANAGER") {
        activeSession.current = null;
        const forgotten = forgetIndicators();
        setState({ status: "restricted" });
        const cleanup = trackCleanup(
          sessionStore.clearRefreshToken(),
          forgotten,
        );
        void authService.logout(renewed.refreshToken).catch(() => {});
        await cleanup;
        throw new Error("Manager access is required.");
      }

      session.credentials = renewed;
      memory.current = renewed.refreshToken;
      session.pendingWrite = sessionStore
        .setRefreshToken(renewed.refreshToken)
        .catch(() => {});
      try {
        await session.pendingWrite;
      } finally {
        session.pendingWrite = undefined;
      }
      if (activeSession.current !== session) return;
      publishSession(renewed);
    },
    [publishSession, trackCleanup],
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
