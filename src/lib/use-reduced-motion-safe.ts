"use client";

import { useSyncExternalStore } from "react";
import { useReducedMotion } from "motion/react";

const emptySubscribe = () => () => {};

/*
  Preferensi reduced motion tidak tersedia di server. Kalau komponen langsung
  bercabang dari nilainya, HTML server dan klien berbeda dan React melaporkan
  hydration mismatch. Hook ini mengembalikan false pada render pertama, sama
  seperti server, lalu nilai sebenarnya setelah hidrasi. Dengan begitu markup
  cocok dulu, dan gerak dimatikan sesudahnya.
*/
export function useReducedMotionSafe() {
  const prefersReduced = useReducedMotion();
  const hydrated = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  return hydrated ? Boolean(prefersReduced) : false;
}
