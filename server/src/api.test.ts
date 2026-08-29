import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { app } from './index.js';

describe('quiz REST', () => {
  it('creates game with join code', async () => {
    const res = await request(app)
      .post('/api/games')
      .send({ title: 'Science' });
    expect(res.status).toBe(201);
    expect(res.body.code).toMatch(/^[A-Z0-9]{4}$/);
  });
});
