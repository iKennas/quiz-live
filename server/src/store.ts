export interface Question {
  id: string;
  prompt: string;
  choices: string[];
  correctIndex: number;
  points: number;
}

export interface Player {
  id: string;
  name: string;
  score: number;
}

export type GamePhase = 'lobby' | 'question' | 'reveal' | 'finished';

export interface Game {
  id: string;
  code: string;
  hostId: string;
  title: string;
  questions: Question[];
  players: Map<string, Player>;
  phase: GamePhase;
  currentQuestion: number;
  answers: Map<string, number>;
}

export interface QuizStore {
  games: Map<string, Game>;
}

export function createStore(): QuizStore {
  return { games: new Map() };
}

function uid(p: string): string {
  return `${p}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

function genCode(): string {
  return Math.random().toString(36).slice(2, 6).toUpperCase();
}

export function createGame(
  store: QuizStore,
  hostId: string,
  title: string,
  questions: Omit<Question, 'id'>[]
): Game {
  const game: Game = {
    id: uid('game'),
    code: genCode(),
    hostId,
    title,
    questions: questions.map((q) => ({ ...q, id: uid('q') })),
    players: new Map(),
    phase: 'lobby',
    currentQuestion: -1,
    answers: new Map(),
  };
  store.games.set(game.id, game);
  store.games.set(game.code, game);
  return game;
}

export function joinGame(store: QuizStore, code: string, playerName: string): { game: Game; player: Player } {
  const game = store.games.get(code.toUpperCase());
  if (!game) throw new Error('Game not found');
  if (game.phase !== 'lobby') throw new Error('Game already started');
  const player: Player = { id: uid('plyr'), name: playerName, score: 0 };
  game.players.set(player.id, player);
  return { game, player };
}

export function startQuestion(game: Game): Question | null {
  if (game.currentQuestion + 1 >= game.questions.length) {
    game.phase = 'finished';
    return null;
  }
  game.currentQuestion++;
  game.phase = 'question';
  game.answers.clear();
  return game.questions[game.currentQuestion];
}

export function submitAnswer(game: Game, playerId: string, choiceIndex: number): void {
  if (game.phase !== 'question') throw new Error('Not accepting answers');
  if (!game.players.has(playerId)) throw new Error('Player not found');
  game.answers.set(playerId, choiceIndex);
}

export function revealAnswers(game: Game): void {
  if (game.phase !== 'question') throw new Error('Cannot reveal now');
  const q = game.questions[game.currentQuestion];
  for (const [playerId, choice] of game.answers) {
    const player = game.players.get(playerId)!;
    if (choice === q.correctIndex) {
      player.score += q.points;
    }
  }
  game.phase = 'reveal';
}

export function leaderboard(game: Game): Player[] {
  return [...game.players.values()].sort((a, b) => b.score - a.score);
}

export function gameState(game: Game) {
  const q = game.questions[game.currentQuestion];
  return {
    id: game.id,
    code: game.code,
    title: game.title,
    phase: game.phase,
    currentQuestion: game.currentQuestion,
    question: game.phase === 'question' || game.phase === 'reveal' ? {
      prompt: q.prompt,
      choices: q.choices,
      index: game.currentQuestion,
      total: game.questions.length,
      correctIndex: game.phase === 'reveal' ? q.correctIndex : undefined,
    } : null,
    players: leaderboard(game),
    answerCount: game.answers.size,
  };
}
