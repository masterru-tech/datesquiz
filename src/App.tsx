import { useEffect, useReducer, useState } from 'react';
import type { Change, GameState } from './types';
import { QUESTIONS } from './lib/content';
import { clearState, loadState, reducer, saveState } from './lib/state';
import Board from './components/Board';
import ChaosModal from './components/ChaosModal';
import FinalScreen from './components/FinalScreen';
import QuestionModal from './components/QuestionModal';
import Motes from './components/Motes';
import StartScreen from './components/StartScreen';

export default function App() {
  const [state, dispatch] = useReducer(reducer, null as GameState | null);
  const [saved] = useState<GameState | null>(() => loadState());
  const [openId, setOpenId] = useState<string | null>(null);
  const [changes, setChanges] = useState<Change[]>([]);

  // Состояние дублируется в localStorage после каждого изменения
  useEffect(() => {
    if (state) saveState(state);
  }, [state]);

  const openQuestion = openId ? QUESTIONS.find((x) => x.id === openId) ?? null : null;

  const handleResolve = (id: string, scores: number[], dir?: 1 | -1) => {
    if (!state) return;
    const diffs = scores
      .map((s, i) => ({ i, d: s - state.scores[i], key: Date.now() + i }))
      .filter((c) => c.d !== 0);
    setChanges(diffs);
    window.setTimeout(() => setChanges([]), 1800);
    dispatch({ type: 'resolve', id, scores, dir });
    setOpenId(null);
  };

  const handleRemove = (index: number) => {
    if (!state) return;
    const name = state.players[index];
    const last = state.players.length === 1;
    const text = `Исключить игрока ${name} из игры?${last ? ' Это последний игрок — игра завершится.' : ''}`;
    if (window.confirm(text)) dispatch({ type: 'remove', index });
  };

  const handleFinish = () => {
    if (window.confirm('Завершить игру и показать итоги?')) dispatch({ type: 'finish' });
  };

  const handleNewGame = () => {
    clearState();
    dispatch({ type: 'reset' });
  };

  const screen = !state ? 'start' : state.finished ? 'final' : 'board';

  return (
    <div className="relative h-full w-full overflow-hidden">
      <Motes />

      {screen === 'start' && (
        <StartScreen
          saved={saved && !saved.finished && saved.played.length > 0 ? saved : null}
          onStart={(players) => dispatch({ type: 'start', players })}
          onContinue={() => saved && dispatch({ type: 'restore', state: saved })}
        />
      )}

      {screen === 'board' && state && (
        <Board
          state={state}
          changes={changes}
          onOpen={(q) => setOpenId(q.id)}
          onFinish={handleFinish}
          onRemove={handleRemove}
        />
      )}

      {screen === 'final' && state && (
        <FinalScreen players={state.players} scores={state.scores} onNewGame={handleNewGame} />
      )}

      {openQuestion && state &&
        (openQuestion.type === 'chaos' ? (
          <ChaosModal
            key={openQuestion.id}
            q={openQuestion}
            players={state.players}
            current={state.current}
            dir={state.dir}
            scores={state.scores}
            onResolve={(scores, dir) => handleResolve(openQuestion.id, scores, dir)}
          />
        ) : (
          <QuestionModal
            key={openQuestion.id}
            q={openQuestion}
            players={state.players}
            current={state.current}
            dir={state.dir}
            scores={state.scores}
            onResolve={(scores) => handleResolve(openQuestion.id, scores)}
          />
        ))}
    </div>
  );
}
