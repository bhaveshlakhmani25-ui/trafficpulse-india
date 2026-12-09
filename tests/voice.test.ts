import { describe, it, expect, vi } from 'vitest';
import { AlertAnnouncer, alertToSpeech, spokenDistance } from '../lib/voice/announcer';
import { Alert } from '../lib/mobility/types';

const mk = (over: Partial<Alert>): Alert => ({
  id: 'a1', severity: 'high', alertClass: 'INCIDENT_RISK', type: 'risk', title: 'Incident risk is high for the next 30 min.',
  roadName: 'Ring Road', distanceMeters: 1800, expectedDelaySeconds: 300, timestamp: '',
  sourceType: 'simulation', provenance: 'SYSTEM_GENERATED', dataClass: 'PREDICTED', ...over,
});

describe('alertToSpeech', () => {
  it('builds a short spoken warning with distance and delay', () => {
    expect(alertToSpeech(mk({}))).toBe('Warning ahead on Ring Road. Incident risk is high for the next 30 min, in about 1.8 kilometres. Expect about 5 minutes delay.');
  });
  it('stays silent for low severity and omits a zero delay', () => {
    expect(alertToSpeech(mk({ severity: 'low' }))).toBeNull();
    expect(alertToSpeech(mk({ expectedDelaySeconds: 0 }))).not.toMatch(/delay/);
  });
  it('omits the distance instead of inventing one when it is unknown', () => {
    expect(alertToSpeech(mk({ distanceMeters: undefined, expectedDelaySeconds: 0 }))).toBe('Warning ahead on Ring Road. Incident risk is high for the next 30 min.');
  });
  it('rounds distances for speech', () => {
    expect(spokenDistance(840)).toBe('800 metres');
    expect(spokenDistance(2000)).toBe('2 kilometres');
  });
});

describe('AlertAnnouncer', () => {
  it('speaks the top new alert once, then moves on, then repeats after the cooldown', () => {
    let t = 0;
    const speak = vi.fn();
    const a = new AlertAnnouncer(speak, 1000, () => t, 0);
    const alerts = [mk({ id: 'a1' }), mk({ id: 'a2', roadName: 'Outer Ring' })];

    expect(a.announce(alerts)).toMatch(/Ring Road/);
    expect(a.announce(alerts)).toMatch(/Outer Ring/); // a1 on cooldown, next alert
    expect(a.announce(alerts)).toBeNull();            // both on cooldown
    t = 1500;
    expect(a.announce(alerts)).toMatch(/Ring Road/);  // cooldown over
    expect(speak).toHaveBeenCalledTimes(3);
  });

  it('waits a minimum gap between announcements', () => {
    let t = 0;
    const speak = vi.fn();
    const a = new AlertAnnouncer(speak, 120_000, () => t, 8000);
    a.announce([mk({ id: 'a1' })]);
    t = 3000;
    expect(a.announce([mk({ id: 'a2', roadName: 'Other' })])).toBeNull();
    t = 8000;
    expect(a.announce([mk({ id: 'a2', roadName: 'Other' })])).toMatch(/Other/);
  });

  it('does not say "Unnamed road"', () => {
    expect(alertToSpeech(mk({ roadName: 'Unnamed road', expectedDelaySeconds: 0 }))).toMatch(/^Warning ahead\. /);
  });

  it('does not repeat the same sentence from different segments of one road', () => {
    const speak = vi.fn();
    const a = new AlertAnnouncer(speak);
    a.announce([mk({ id: 'seg1' })]);
    a.announce([mk({ id: 'seg2' })]);
    expect(speak).toHaveBeenCalledTimes(1);
  });

  it('never speaks low-severity alerts', () => {
    const speak = vi.fn();
    expect(new AlertAnnouncer(speak).announce([mk({ severity: 'low' })])).toBeNull();
    expect(speak).not.toHaveBeenCalled();
  });
});
