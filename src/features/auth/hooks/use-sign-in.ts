import { useEffect, useRef, useState } from "react";

import { HttpError } from "@/services/http";

// Product policy from the approved sign-in card: estimate a wait after five
// consecutive credential refusals; the portal remains the authentication authority.
const refusalLimit = 5;
const estimateDurationMs = 15 * 60_000;
const refusalMessage = "E-mail ou senha incorretos";
const estimateMessage =
  "Muitas tentativas. Aguarde 15 minutos e tente de novo.";

type Refusals = { count: number; expiresAt?: number };
type Feedback = { message: string; expiresAt?: number };

export function useSignIn(
  signIn: (email: string, password: string) => Promise<void>,
) {
  const refusals = useRef(new Map<string, Refusals>());
  const inFlight = useRef(false);
  const [pending, setPending] = useState(false);
  const [feedback, setFeedback] = useState<Feedback>();

  useEffect(() => {
    if (feedback?.expiresAt === undefined) return;
    const timer = setTimeout(
      () => {
        setFeedback((current) => (current === feedback ? undefined : current));
      },
      Math.max(0, feedback.expiresAt - Date.now()),
    );
    return () => clearTimeout(timer);
  }, [feedback]);

  async function submit(email: string, password: string) {
    if (inFlight.current) return false;
    inFlight.current = true;
    setPending(true);
    setFeedback(undefined);
    const address = email.trim().toLowerCase();

    try {
      await signIn(address, password);
      refusals.current.delete(address);
      return true;
    } catch (error) {
      if (error instanceof HttpError && error.status === 401) {
        const now = Date.now();
        const previous = refusals.current.get(address);
        const active =
          previous?.expiresAt !== undefined && previous.expiresAt <= now
            ? undefined
            : previous;
        const count = (active?.count ?? 0) + 1;
        const expiresAt =
          active?.expiresAt ??
          (count >= refusalLimit ? now + estimateDurationMs : undefined);
        refusals.current.set(address, { count, expiresAt });
        setFeedback({
          message: expiresAt === undefined ? refusalMessage : estimateMessage,
          expiresAt,
        });
      } else {
        setFeedback({
          message:
            error instanceof HttpError &&
            error.isNetworkError &&
            !error.isTimeout
              ? "Sem conexão. Confira a internet e tente de novo."
              : "Não foi possível entrar. Tente novamente.",
        });
      }
      return false;
    } finally {
      inFlight.current = false;
      setPending(false);
    }
  }

  return { pending, feedback: feedback?.message, submit };
}
