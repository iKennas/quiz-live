import http from 'http';
import express from 'express';
import { WebSocketServer, WebSocket } from 'ws';
import {
  createStore,
  createGame,
  joinGame,
  startQuestion,
  submitAnswer,
  revealAnswers,
  gameState,
} from './store.js';

const app = express();
app.use(express.json());
const store = createStore();

app.post('/api/games', (req, res) => {
  const hostId = req.body.hostId ?? 'host';
  const game = createGame(store, hostId, req.body.title ?? 'Quiz', req.body.questions ?? [
    { prompt: 'Capital of France?', choices: ['London', 'Paris', 'Berlin'], correctIndex: 1, points: 1000 },
    { prompt: '2 + 2 = ?', choices: ['3', '4', '5'], correctIndex: 1, points: 1000 },
  ]);
  res.status(201).json({ id: game.id, code: game.code });
});

const server = http.createServer(app);
const wss = new WebSocketServer({ server, path: '/ws' });

type Client = { ws: WebSocket; gameCode?: string; playerId?: string; isHost?: boolean };

const clients = new Set<Client>();

function broadcast(code: string, payload: object) {
  const msg = JSON.stringify(payload);
  for (const c of clients) {
    if (c.gameCode === code && c.ws.readyState === WebSocket.OPEN) {
      c.ws.send(msg);
    }
  }
}

wss.on('connection', (ws) => {
  const client: Client = { ws };
  clients.add(client);

  ws.on('message', (raw) => {
    try {
      const msg = JSON.parse(raw.toString()) as { type: string; [k: string]: unknown };
      handleMessage(client, msg);
    } catch {
      ws.send(JSON.stringify({ type: 'error', message: 'Invalid message' }));
    }
  });

  ws.on('close', () => clients.delete(client));
});

function handleMessage(client: Client, msg: { type: string; [k: string]: unknown }) {
  switch (msg.type) {
    case 'create': {
      const game = createGame(store, String(msg.hostId ?? 'host'), String(msg.title ?? 'Live Quiz'), [
        { prompt: '2+2?', choices: ['3', '4', '5'], correctIndex: 1, points: 1000 },
      ]);
      client.gameCode = game.code;
      client.isHost = true;
      wsSend(client, { type: 'state', ...gameState(game) });
      break;
    }
    case 'join': {
      const { game, player } = joinGame(store, String(msg.code), String(msg.name));
      client.gameCode = game.code;
      client.playerId = player.id;
      broadcast(game.code, { type: 'state', ...gameState(game) });
      break;
    }
    case 'start_question': {
      const game = store.games.get(String(client.gameCode));
      if (!game || !client.isHost) return;
      startQuestion(game);
      broadcast(game.code, { type: 'state', ...gameState(game) });
      break;
    }
    case 'answer': {
      const game = store.games.get(String(client.gameCode));
      if (!game || !client.playerId) return;
      submitAnswer(game, client.playerId, Number(msg.choiceIndex));
      broadcast(game.code, { type: 'state', ...gameState(game) });
      break;
    }
    case 'reveal': {
      const game = store.games.get(String(client.gameCode));
      if (!game || !client.isHost) return;
      revealAnswers(game);
      broadcast(game.code, { type: 'state', ...gameState(game) });
      break;
    }
  }
}

function wsSend(client: Client, payload: object) {
  if (client.ws.readyState === WebSocket.OPEN) {
    client.ws.send(JSON.stringify(payload));
  }
}

export { app, server, store, wss };

const port = Number(process.env.PORT ?? 4003);
if (process.env.NODE_ENV !== 'test') {
  server.listen(port, () => console.log(`quiz-live on :${port}`));
}
