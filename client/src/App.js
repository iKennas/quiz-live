import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useEffect, useRef, useState } from 'react';
export default function App() {
    const [mode, setMode] = useState('home');
    const [state, setState] = useState({ phase: 'lobby', players: [] });
    const [joinCode, setJoinCode] = useState('');
    const [name, setName] = useState('');
    const wsRef = useRef(null);
    function connect() {
        const proto = location.protocol === 'https:' ? 'wss' : 'ws';
        const ws = new WebSocket(`${proto}://${location.host}/ws`);
        ws.onmessage = (ev) => {
            const msg = JSON.parse(ev.data);
            if (msg.type === 'state')
                setState(msg);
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
    function send(type, extra = {}) {
        wsRef.current?.send(JSON.stringify({ type, ...extra }));
    }
    useEffect(() => () => wsRef.current?.close(), []);
    return (_jsxs("div", { style: { fontFamily: 'system-ui', maxWidth: 560, margin: '2rem auto', padding: '0 1rem' }, children: [_jsx("h1", { children: "Quiz Live" }), mode === 'home' && (_jsxs("div", { children: [_jsx("button", { onClick: hostGame, children: "Host a game" }), _jsx("hr", {}), _jsx("input", { placeholder: "Join code", value: joinCode, onChange: (e) => setJoinCode(e.target.value.toUpperCase()) }), _jsx("input", { placeholder: "Your name", value: name, onChange: (e) => setName(e.target.value) }), _jsx("button", { onClick: joinGame, disabled: !joinCode || !name, children: "Join" })] })), mode !== 'home' && (_jsxs(_Fragment, { children: [_jsxs("p", { children: ["Code: ", _jsx("strong", { children: state.code }), " \u00B7 Phase: ", state.phase] }), state.phase === 'lobby' && mode === 'host' && (_jsx("button", { onClick: () => send('start_question'), children: "Start first question" })), state.question && (_jsxs("section", { children: [_jsxs("h2", { children: ["Q", state.question.index + 1, "/", state.question.total, ": ", state.question.prompt] }), state.phase === 'question' && mode === 'player' && state.question.choices.map((c, i) => (_jsx("button", { onClick: () => send('answer', { choiceIndex: i }), style: { display: 'block', width: '100%', marginBottom: 8 }, children: c }, i))), state.phase === 'reveal' && state.question.choices.map((c, i) => (_jsx("div", { style: { padding: 8, background: i === state.question.correctIndex ? '#bbf7d0' : '#f1f5f9', marginBottom: 4 }, children: c }, i))), mode === 'host' && state.phase === 'question' && (_jsxs("p", { children: [state.answerCount, " answers \u00B7 ", _jsx("button", { onClick: () => send('reveal'), children: "Reveal" })] })), mode === 'host' && state.phase === 'reveal' && (_jsx("button", { onClick: () => send('start_question'), children: "Next question" }))] })), _jsx("h2", { children: "Leaderboard" }), _jsx("ol", { children: state.players.map((p) => (_jsxs("li", { children: [p.name, ": ", p.score] }, p.id))) })] }))] }));
}
