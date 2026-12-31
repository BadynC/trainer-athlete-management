import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import type { AddressInfo } from 'node:net';
import type { Server } from 'node:http';
import { createCoachServer, extractResponseText, parseCoachMessages } from './coach.js';

test('requires a non-empty user message at the end of the conversation', () => {
  assert.throws(() => parseCoachMessages({ messages: [] }), /between 1 and 20/);
  assert.throws(
    () => parseCoachMessages({ messages: [{ role: 'assistant', content: 'Ready.' }] }),
    /last message must be from you/,
  );
  assert.throws(
    () => parseCoachMessages({ messages: [{ role: 'user', content: '  ' }] }),
    /must contain/,
  );
});

test('extracts response text from the Responses API payload', () => {
  assert.equal(extractResponseText({ output_text: '  Keep the first set easy.  ' }), 'Keep the first set easy.');
  assert.equal(
    extractResponseText({
      output: [{ content: [{ type: 'output_text', text: 'Start gently.' }] }],
    }),
    'Start gently.',
  );
  assert.equal(extractResponseText({ output: [] }), null);
});

let server: Server;
let baseUrl: string;

before(async () => {
  server = createCoachServer({
    apiKey: 'test-key',
    model: 'test-model',
    fetcher: async (input, init) => {
      assert.equal(new Headers(init?.headers).get('authorization'), 'Bearer test-key');
      const body = JSON.parse(String(init?.body)) as {
        model: string;
        input: Array<{ role: string; content: string }>;
      };
      assert.equal(body.model, 'test-model');
      assert.equal(body.input[0]?.role, 'user');
      assert.match(body.input[0]?.content ?? '', /training.?context/i);
      const isWorkoutPlan = body.input[0]?.content.includes('"availableExercises"') ?? false;
      const output = isWorkoutPlan
        ? JSON.stringify({
            name: 'Foundational strength',
            focus: 'Strength',
            estimatedMinutes: 30,
            rationale: 'A balanced session using the selected equipment and experience level.',
            exercises: [
              { exerciseId: 'goblet-squat', sets: 3, reps: 8, restSeconds: 75 },
              { exerciseId: 'push-up', sets: 3, reps: 8, restSeconds: 60 },
            ],
          })
        : 'Try a comfortable pace.';
      return new Response(JSON.stringify({ output_text: output }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    },
  });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const address = server.address() as AddressInfo;
  baseUrl = `http://127.0.0.1:${address.port}`;
});

after(async () => {
  if (server) {
    await new Promise<void>((resolve, reject) =>
      server.close((error) => (error ? reject(error) : resolve())),
    );
  }
});

test('proxies validated chat to the configured provider and returns its real answer', async () => {
  const response = await fetch(`${baseUrl}/v1/coach`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      messages: [{ role: 'user', content: 'How should I pace this?' }],
      trainingContext: 'Weekly workout goal: 4 sessions.',
    }),
  });
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { reply: 'Try a comfortable pace.' });
});

test('rejects oversized training context before contacting the provider', async () => {
  const response = await fetch(`${baseUrl}/v1/coach`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      messages: [{ role: 'user', content: 'How am I doing?' }],
      trainingContext: 'x'.repeat(6_001),
    }),
  });
  assert.equal(response.status, 400);
  assert.match((await response.json()).error, /context is invalid or too large/);
});

test('generates a validated plan from the supplied catalog and preferences', async () => {
  const response = await fetch(`${baseUrl}/v1/workout-plan`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      focus: 'Strength',
      experience: 'Foundational',
      availableMinutes: 30,
      equipment: ['Dumbbell'],
      trainingContext: 'Weekly workout goal: 4 sessions.',
      exerciseCatalog: [
        {
          id: 'goblet-squat',
          name: 'Goblet squat',
          category: 'Strength',
          equipment: 'Dumbbell',
          detail: 'Quads and glutes',
          primaryMuscles: ['Quadriceps', 'Glutes'],
          secondaryMuscles: ['Core'],
          measureUnit: 'reps',
        },
        {
          id: 'push-up',
          name: 'Push-up',
          category: 'Strength',
          equipment: 'Bodyweight',
          detail: 'Chest and triceps',
          primaryMuscles: ['Chest'],
          secondaryMuscles: ['Triceps'],
          measureUnit: 'reps',
        },
      ],
    }),
  });
  assert.equal(response.status, 200);
  const payload = await response.json() as { plan: { exercises: Array<{ exerciseId: string }> } };
  assert.deepEqual(payload.plan.exercises.map((item) => item.exerciseId), ['goblet-squat', 'push-up']);
});

test('does not call the provider when configuration is missing', async (context) => {
  const unconfigured = createCoachServer({ fetcher: async () => { throw new Error('must not fetch'); } });
  await new Promise<void>((resolve) => unconfigured.listen(0, '127.0.0.1', resolve));
  context.after(
    async () =>
      new Promise<void>((resolve, reject) =>
        unconfigured.close((error) => (error ? reject(error) : resolve())),
      ),
  );
  const address = unconfigured.address() as AddressInfo;
  const response = await fetch(`http://127.0.0.1:${address.port}/v1/coach`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ messages: [{ role: 'user', content: 'Hi' }] }),
  });
  assert.equal(response.status, 503);
  assert.match((await response.json()).error, /not configured/);
});

test('limits coach requests from a single client address', async (context) => {
  const limited = createCoachServer({
    apiKey: 'test-key',
    model: 'test-model',
    requestsPerWindow: 1,
    fetcher: async () => new Response(JSON.stringify({ output_text: 'A real test reply.' })),
  });
  await new Promise<void>((resolve) => limited.listen(0, '127.0.0.1', resolve));
  context.after(
    async () =>
      new Promise<void>((resolve, reject) =>
        limited.close((error) => (error ? reject(error) : resolve())),
      ),
  );
  const address = limited.address() as AddressInfo;
  const url = `http://127.0.0.1:${address.port}/v1/coach`;
  const request = () =>
    fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ messages: [{ role: 'user', content: 'One request' }] }),
    });

  assert.equal((await request()).status, 200);
  const limitedResponse = await request();
  assert.equal(limitedResponse.status, 429);
  assert.ok(Number(limitedResponse.headers.get('retry-after')) > 0);
});
