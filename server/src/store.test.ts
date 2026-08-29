import { describe, it, expect, beforeEach } from 'vitest';
import {
  createStore,
  createGame,
  joinGame,
  startQuestion,
  submitAnswer,
  revealAnswers,
  leaderboard,
} from './store';

describe('quiz store', () => {
  let store: ReturnType<typeof createStore>;

  beforeEach(() => {
    store = createStore();
  });

  it('runs a full game round', () => {
    const game = createGame(store, 'host1', 'Trivia', [
      { prompt: '2+2?', choices: ['3', '4'], correctIndex: 1, points: 1000 },
    ]);
    const { player } = joinGame(store, game.code, 'Alice');
    const q = startQuestion(game)!;
    expect(q.prompt).toBe('2+2?');
    submitAnswer(game, player.id, 1);
    revealAnswers(game);
    expect(leaderboard(game)[0].score).toBe(1000);
  });

  it('rejects join after start', () => {
    const game = createGame(store, 'host1', 'Trivia', [
      { prompt: 'Q?', choices: ['A', 'B'], correctIndex: 0, points: 500 },
    ]);
    startQuestion(game);
    expect(() => joinGame(store, game.code, 'Bob')).toThrow('already started');
  });
});
