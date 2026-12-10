import { SignInEntry } from "@/features/auth";

import { useSession } from "./session-provider";

export function SessionEntry() {
  return <SignInEntry {...useSession()} />;
}
