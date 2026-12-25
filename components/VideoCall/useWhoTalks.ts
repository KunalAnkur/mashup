"use client";

import { useEffect, useRef, useState } from "react";
import { createVoiceMeter, TALKING_LEVEL } from "./voiceLevel";

const HOLD_MS = 1100;

/** The key of whoever is talking now, or null. It waits through short pauses, so names do not flicker. */
export function useWhoTalks(people: { key: string; stream: MediaStream | null }[]): string | null {
  const [talking, setTalking] = useState<string | null>(null);
  const withSound = people.filter((person): person is { key: string; stream: MediaStream } => !!person.stream);
  const key = withSound.map((person) => `${person.key}:${person.stream.id}`).join(" ");
  const peopleRef = useRef(withSound);
  useEffect(() => {
    peopleRef.current = withSound;
  });

  useEffect(() => {
    const meters = peopleRef.current.map((person) => ({ key: person.key, meter: createVoiceMeter(person.stream) }));
    if (meters.length === 0) return;
    let current: string | null = null;
    let heardAt = 0;
    const timer = setInterval(() => {
      const levels = meters.map(({ key: who, meter }) => ({ who, level: meter.read() }));
      const loudest = levels.reduce((best, next) => (next.level > best.level ? next : best));
      const now = performance.now();
      const currentLevel = levels.find((entry) => entry.who === current)?.level ?? 0;
      if (currentLevel > TALKING_LEVEL) heardAt = now;
      if (loudest.level > TALKING_LEVEL && (current === null || now - heardAt > HOLD_MS / 2)) {
        current = loudest.who;
        heardAt = now;
        setTalking(current);
      } else if (current !== null && now - heardAt > HOLD_MS) {
        current = null;
        setTalking(null);
      }
    }, 110);
    return () => {
      clearInterval(timer);
      meters.forEach(({ meter }) => meter.stop());
      setTalking(null);
    };
  }, [key]);

  return talking;
}
