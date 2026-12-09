import { describe, it, expect, vi } from 'vitest';
import { askCopilot, parseRequest } from '../lib/copilot/ask';
import { RiskBrief } from '../lib/copilot/riskBrief';

const brief: RiskBrief = {
  city: 'delhi', dataNote: 'SIMULATED', weather: null, activeIncidents: [], blackSpots: [], blackSpotSource: null,
  topRisks: [{ road: 'Ring Road', segmentId: 's1', score: 80, level: 'HIGH', confidence: 0.7, factors: ['Rainfall'] }],
};
const req = { question: 'Is Ring Road safe?', brief };

describe('parseRequest', () => {
  it('accepts a good request and rejects bad ones', () => {
    expect(parseRequest(req)).not.toBeNull();
    expect(parseRequest(null)).toBeNull();
    expect(parseRequest({ question: '', brief })).toBeNull();
    expect(parseRequest({ question: 'x'.repeat(301), brief })).toBeNull();
    expect(parseRequest({ question: 'hi', brief: { topRisks: 'nope' } })).toBeNull();
    expect(parseRequest({ question: 'hi', brief: { ...brief, dataNote: 'x'.repeat(9000) } })).toBeNull();
  });
});

describe('askCopilot', () => {
  it('uses the offline answer when no API key is set, without calling the network', async () => {
    const fetchImpl = vi.fn();
    const r = await askCopilot(req, { fetchImpl: fetchImpl as unknown as typeof fetch });
    expect(r.source).toBe('offline');
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it('returns Claude text and sends the facts plus the key', async () => {
    const fetchImpl = vi.fn().mockResolvedValue(new Response(JSON.stringify({ content: [{ type: 'text', text: 'Ring Road is high risk.' }] })));
    const r = await askCopilot(req, { apiKey: 'sk-test', fetchImpl: fetchImpl as unknown as typeof fetch });
    expect(r).toEqual({ answer: 'Ring Road is high risk.', source: 'claude' });
    const [, init] = fetchImpl.mock.calls[0];
    expect(init.headers['x-api-key']).toBe('sk-test');
    expect(JSON.parse(init.body).messages[0].content).toContain('Ring Road');
  });

  it('falls back to the offline answer on API errors', async () => {
    const fetchImpl = vi.fn().mockResolvedValue(new Response('boom', { status: 500 }));
    const r = await askCopilot(req, { apiKey: 'sk-test', fetchImpl: fetchImpl as unknown as typeof fetch });
    expect(r.source).toBe('offline-fallback');
    expect(r.answer).toMatch(/Ring Road: HIGH/);
  });
});
