import { useEffect, useRef, useState } from 'react';

type Player = { id: string; name: string; score: number };
type State = {
  code?: string;
  title?: string;
  phase: string;
  question?: { prompt: string; choices: string[]; index: number; total: number; correctIndex?: number };
  players: Player[];
  answerCount?: number;
};

export default function App() {
  const [mode, setMode] = useState<'home' | 'host' | 'player'>('home');
  const [state, setState] = useState<State>({ phase: 'lobby', players: [] });
  const [joinCode, setJoinCode] = useState('');
  const [name, setName] = useState('');
  const wsRef = useRef<WebSocket | null>(null);

  function connect() {
    const proto = location.protocol === 'https:' ? 'wss' : 'ws';
    const ws = new WebSocket(`${proto}://${location.host}/ws`);
    ws.onmessage = (ev) => {
      const msg = JSON.parse(ev.data);
      if (msg.type === 'state') setState(msg);
    };
    wsRef.current = ws;
    return ws;
  }

  function hostGame() {
    const ws = connect();
    ws.onopen = () => {
      ws.send(JSON.stringify({ type: 'create', title: 'Demo Quiz', hostId: 'host1' }));
      setMode('host');
    };
  }

  function joinGame() {
    const ws = connect();
    ws.onopen = () => {
      ws.send(JSON.stringify({ type: 'join', code: joinCode, name }));
      setMode('player');
    };
  }

  function send(type: string, extra: object = {}) {
    wsRef.current?.send(JSON.stringify({ type, ...extra }));
  }

  useEffect(() => () => wsRef.current?.close(), []);

  return (
    <div style={{ fontFamily: 'system-ui', maxWidth: 560, margin: '2rem auto', padding: '0 1rem' }}>
      <h1>Quiz Live</h1>

      {mode === 'home' && (
        <div>
          <button onClick={hostGame}>Host a game</button>
          <hr />
          <input placeholder="Join code" value={joinCode} onChange={(e) => setJoinCode(e.target.value.toUpperCase())} />
          <input placeholder="Your name" value={name} onChange={(e) => setName(e.target.value)} />
          <button onClick={joinGame} disabled={!joinCode || !name}>Join</button>
        </div>
      )}

      {mode !== 'home' && (
        <>
          <p>Code: <strong>{state.code}</strong> · Phase: {state.phase}</p>

          {state.phase === 'lobby' && mode === 'host' && (
            <button onClick={() => send('start_question')}>Start first question</button>
          )}

          {state.question && (
            <section>
              <h2>Q{state.question.index + 1}/{state.question.total}: {state.question.prompt}</h2>
              {state.phase === 'question' && mode === 'player' && state.question.choices.map((c, i) => (
                <button key={i} onClick={() => send('answer', { choiceIndex: i })} style={{ display: 'block', width: '100%', marginBottom: 8 }}>{c}</button>
              ))}
              {state.phase === 'reveal' && state.question.choices.map((c, i) => (
                <div key={i} style={{ padding: 8, background: i === state.question!.correctIndex ? '#bbf7d0' : '#f1f5f9', marginBottom: 4 }}>{c}</div>
              ))}
              {mode === 'host' && state.phase === 'question' && (
                <p>{state.answerCount} answers · <button onClick={() => send('reveal')}>Reveal</button></p>
              )}
              {mode === 'host' && state.phase === 'reveal' && (
                <button onClick={() => send('start_question')}>Next question</button>
              )}
            </section>
          )}

          <h2>Leaderboard</h2>
          <ol>
            {state.players.map((p) => (
              <li key={p.id}>{p.name}: {p.score}</li>
            ))}
          </ol>
        </>
      )}
    </div>
  );
}
