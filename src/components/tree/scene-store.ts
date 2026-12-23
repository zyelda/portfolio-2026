"use client";

import { useSyncExternalStore } from "react";
import type { BeatId } from "./timeline";

/*
  Jembatan antara isi halaman (React) dan gambar di kanvas. Kanvas membaca
  nilai ini setiap frame tanpa memicu render ulang React. Arah sebaliknya
  (beat yang sedang aktif) ditulis engine dan dibaca komponen, misalnya
  supaya video galeri hanya berputar saat fotonya sedang dilihat.
*/
type BirdMood = "idle" | "thinking" | "answer";

export type SceneState = {
  ready: boolean;
  paused: boolean;
  windOn: boolean;
  reduced: boolean;
  playing: boolean;
  beat: BeatId;
  noteCount: number;
  /* Slot galeri yang sudah terisi, satu bit per slot. */
  photoMask: number;
  /* Waktu (performance.now) ketikan terakhir di buku tamu. */
  typingAt: number;
  /* Catatan baru yang sedang ditempel anak ke pohon. */
  stickAt: number;
  stickSlot: number;
  bird: BirdMood;
  birdAt: number;
  /* Buah sosial yang dipetik. */
  pickIndex: number;
  pickAt: number;
  /* Amplop sertifikat yang sedang dibuka, -1 kalau tidak ada. */
  certIndex: number;
  certOpen: boolean;
  version: number;
};

export const scene: SceneState = {
  ready: false,
  paused: false,
  windOn: false,
  reduced: false,
  playing: false,
  beat: "intro",
  noteCount: 0,
  photoMask: 0,
  typingAt: -1e9,
  stickAt: -1e9,
  stickSlot: 0,
  bird: "idle",
  birdAt: -1e9,
  pickIndex: -1,
  pickAt: -1e9,
  certIndex: -1,
  certOpen: false,
  version: 0,
};

const listeners = new Set<() => void>();

export function setScene(patch: Partial<Omit<SceneState, "version">>) {
  let changed = false;
  for (const key of Object.keys(patch) as (keyof typeof patch)[]) {
    if (scene[key] !== patch[key]) {
      changed = true;
      break;
    }
  }
  if (!changed) return;
  Object.assign(scene, patch);
  scene.version += 1;
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useSceneValue<K extends keyof SceneState>(key: K): SceneState[K] {
  return useSyncExternalStore(
    subscribe,
    () => scene[key],
    () => scene[key]
  );
}
