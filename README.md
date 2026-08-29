# quiz-live

Kahoot-style live quiz: host creates a game, players join with a **4-letter code**, answer questions in **real time over WebSocket**, and see a **leaderboard**.

React + Express + `ws`. In-memory game state.

## Run

```bash
npm install
npm run dev
```

- UI: [http://localhost:5175](http://localhost:5175)
- API + WebSocket: [http://localhost:4003](http://localhost:4003)

Open two browser windows: **Host a game** in one, **Join** with the code in the other. Host starts questions, players answer, host reveals scores.

## WebSocket messages

| type | Who | Description |
|------|-----|-------------|
| `create` | host | Create game |
| `join` | player | Join with code + name |
| `start_question` | host | Push next question |
| `answer` | player | Submit choice index |
| `reveal` | host | Score answers + show correct choice |

Server broadcasts `{ type: "state", ... }` after each action.

## Tests

```bash
npm test
```

## License

MIT — see [LICENSE](LICENSE).
