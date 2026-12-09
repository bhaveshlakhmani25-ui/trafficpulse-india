import { Alert } from '../mobility/types';

const SEVERITY_WORD: Record<Alert['severity'], string> = { critical: 'Danger', high: 'Warning', medium: 'Caution', low: '' };

export function spokenDistance(meters: number): string {
  if (meters < 1000) return `${Math.max(100, Math.round(meters / 100) * 100)} metres`;
  return `${(meters / 1000).toFixed(1).replace(/\.0$/, '')} kilometres`;
}

/** Turns an alert into a short sentence a driver can take in at a glance. Low-severity alerts stay silent. */
export function alertToSpeech(alert: Alert): string | null {
  const lead = SEVERITY_WORD[alert.severity];
  if (!lead) return null;
  const delayMin = Math.round(alert.expectedDelaySeconds / 60);
  return [
    /^unnamed|unknown/i.test(alert.roadName) ? `${lead} ahead.` : `${lead} ahead on ${alert.roadName}.`,
    alert.distanceMeters !== undefined
      ? `${alert.title.replace(/\.$/, '')}, in about ${spokenDistance(alert.distanceMeters)}.`
      : `${alert.title.replace(/\.$/, '')}.`,
    delayMin >= 1 ? `Expect about ${delayMin} minute${delayMin > 1 ? 's' : ''} delay.` : '',
  ].filter(Boolean).join(' ');
}

/**
 * Speaks the most important new alert, never the same one twice within the cooldown.
 * `alerts` must already be priority-sorted (AlertEngine does this).
 */
export class AlertAnnouncer {
  private spoken = new Map<string, number>();
  private lastSpokenAt = -Infinity;

  constructor(
    private speak: (text: string) => void,
    private cooldownMs = 120_000,
    private now: () => number = Date.now,
    /** minimum quiet time between any two announcements, so the driver is not flooded */
    private minGapMs = 8_000
  ) {}

  announce(alerts: Alert[]): string | null {
    const t = this.now();
    if (t - this.lastSpokenAt < this.minGapMs) return null;
    for (const alert of alerts) {
      const text = alertToSpeech(alert);
      if (!text) continue;
      // One road is often many map segments with identical alerts, so dedupe on the sentence as well as the id.
      const recent = (key: string) => { const last = this.spoken.get(key); return last !== undefined && t - last < this.cooldownMs; };
      if (recent(alert.id) || recent(text)) continue;
      this.spoken.set(alert.id, t);
      this.spoken.set(text, t);
      this.lastSpokenAt = t;
      this.speak(text);
      return text;
    }
    return null;
  }

  reset() { this.spoken.clear(); this.lastSpokenAt = -Infinity; }
}
