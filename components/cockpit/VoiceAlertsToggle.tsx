'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useCityContext } from '../../lib/contexts/CityContext';
import { AlertAnnouncer } from '../../lib/voice/announcer';
import { speak, stopSpeaking, useSpeechSupported } from '../../lib/voice/speech';

/** Speaks the most important new road-ahead alert while enabled. Off by default (browsers need a click first). */
export default function VoiceAlertsToggle() {
  const { mobilityState } = useCityContext();
  const [enabled, setEnabled] = useState(false);
  const supported = useSpeechSupported();
  const announcer = useRef(new AlertAnnouncer(speak));

  useEffect(() => {
    if (enabled && mobilityState) announcer.current.announce(mobilityState.alerts);
  }, [enabled, mobilityState]);

  if (!supported) return null;

  const toggle = () => {
    if (enabled) { stopSpeaking(); announcer.current.reset(); }
    setEnabled(e => !e);
  };

  return (
    <button
      onClick={toggle}
      aria-pressed={enabled}
      title="Speak road-ahead warnings aloud"
      className={`text-[11px] font-bold px-2.5 py-1 rounded-none border ${enabled ? 'border-[var(--tp-accent)] text-[var(--tp-accent)] bg-[var(--tp-accent-dim)]' : 'border-[var(--tp-border)] text-[var(--tp-text-muted)]'}`}
    >
      {enabled ? '🔊 Voice on' : '🔈 Voice off'}
    </button>
  );
}
