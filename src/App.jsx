import { useRef } from 'react';
import { CANVAS_W, CANVAS_H, TOWER_TYPES } from './game/constants.js';
import { useGameEngine } from './game/useGameEngine.js';
import './App.css';

export default function App() {
  const canvasRef = useRef(null);
  const { ui, startWave, setPlacing, cancelPlacing, sellTower, upgradeTower, handleCanvasClick, handleCanvasMove } = useGameEngine(canvasRef);

  const towers = [
    { type: 'basic',  emoji: '🔵' },
    { type: 'sniper', emoji: '🔴' },
    { type: 'splash', emoji: '🟠' },
    { type: 'slow',   emoji: '🟣' },
  ];

  return (
    <div className="game-wrapper">
      <div className="sidebar">
        <h1 className="title">타워 디펜스</h1>

        <div className="stats">
          <div className="stat"><span className="stat-icon">❤️</span><span>{ui.lives}</span></div>
          <div className="stat"><span className="stat-icon">💰</span><span>{ui.gold}</span></div>
          <div className="stat"><span className="stat-icon">⭐</span><span>{ui.score}</span></div>
        </div>

        <div className="wave-info">
          웨이브 {ui.wave} / {ui.totalWaves}
        </div>

        {ui.phase === 'prep' && (
          <button className="btn btn-start" onClick={startWave}>
            ▶ 웨이브 시작
          </button>
        )}
        {ui.phase === 'wave' && (
          <div className="wave-badge">전투 중...</div>
        )}

        <div className="section-title">포탑 건설</div>
        <div className="tower-list">
          {towers.map(({ type, emoji }) => {
            const cfg = TOWER_TYPES[type];
            const active = ui.placingType === type;
            const canAfford = ui.gold >= cfg.cost;
            return (
              <button
                key={type}
                className={`tower-btn ${active ? 'active' : ''} ${!canAfford ? 'cannot-afford' : ''}`}
                onClick={() => active ? cancelPlacing() : setPlacing(type)}
              >
                <span className="tower-emoji">{emoji}</span>
                <div className="tower-info">
                  <div className="tower-name">{cfg.name}</div>
                  <div className="tower-stats">
                    💰{cfg.cost} | 💥{cfg.damage} | 📡{cfg.range}칸
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {ui.selectedTower && (
          <div className="selected-panel">
            <div className="section-title">선택된 포탑</div>
            <div className="tower-detail">
              <div>{TOWER_TYPES[ui.selectedTower.type].name}</div>
              <div>레벨: {'★'.repeat(ui.selectedTower.level)}</div>
              <div>처치: {ui.selectedTower.kills}</div>
            </div>
            <div className="tower-actions">
              {ui.selectedTower.level < 3 && (
                <button
                  className={`btn btn-upgrade ${ui.gold < ui.selectedTower.upgradeCost ? 'disabled' : ''}`}
                  onClick={upgradeTower}
                >
                  업그레이드 💰{ui.selectedTower.upgradeCost}
                </button>
              )}
              <button className="btn btn-sell" onClick={sellTower}>
                매각
              </button>
            </div>
          </div>
        )}

        <div className="help">
          <div className="section-title">도움말</div>
          <ul>
            <li>포탑을 선택 후 초록 칸에 건설</li>
            <li>경로 위엔 건설 불가</li>
            <li>포탑 클릭 → 업그레이드/매각</li>
            <li>최대 레벨: ★★★</li>
          </ul>
        </div>
      </div>

      <div className="canvas-area">
        <canvas
          ref={canvasRef}
          width={CANVAS_W}
          height={CANVAS_H}
          className="game-canvas"
          onClick={handleCanvasClick}
          onMouseMove={handleCanvasMove}
        />
        {(ui.phase === 'gameover' || ui.phase === 'victory') && (
          <div className="overlay">
            <div className="overlay-box">
              <div className="overlay-title">
                {ui.phase === 'victory' ? '🎉 승리!' : '💀 게임 오버'}
              </div>
              <div className="overlay-score">점수: {ui.score}</div>
              <button className="btn btn-start" onClick={() => window.location.reload()}>
                다시 시작
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
