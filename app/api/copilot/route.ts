import { askCopilot, parseRequest } from '../../../lib/copilot/ask';

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: 'Invalid JSON' }, { status: 400 });
  }
  const parsed = parseRequest(body);
  if (!parsed) return Response.json({ error: 'Invalid question or brief' }, { status: 400 });

  return Response.json(await askCopilot(parsed, { apiKey: process.env.ANTHROPIC_API_KEY }));
}
