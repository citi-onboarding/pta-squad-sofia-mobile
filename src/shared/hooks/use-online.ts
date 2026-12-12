import { useEffect, useState } from "react";

import { connectivity } from "./connectivity";

export function useOnline(): boolean {
  const [online, setOnline] = useState(true);
  useEffect(() => connectivity.subscribe(setOnline), []);
  return online;
}
