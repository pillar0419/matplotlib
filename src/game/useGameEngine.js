import { useRef, useState, useCallback, useEffect } from 'react';
import { Enemy, Tower } from './entities.js';
import { WAVE_CONFIGS, TOWER_TYPES, PATH, CELL_SIZE, COLS, ROWS } from './constants.js';
import { drawMap, drawHover } from './renderer.js';

const pathSet = new Set(PATH.map(([c, r]) => `${c},${r}`));

const INITIAL_HP = 20;
const INITIAL_GOLD = 200;

export function useGameEngine(canvasRef) {
  const stateRef = useRef({
    enemies: [],
    towers: [],
    projectiles: [],
    particles: [],
    wave: 0,
    spawnQueue: [],
    spawnTimer: 0,
    spawnInterval: 40,
    waveActive: false,
    phase: 'prep', // 'prep' | 'wave' | 'gameover' | 'victory'
    gold: INITIAL_GOLD,
    lives: INITIAL_HP,
    score: 0,
    frame: 0,
    selectedTower: null,
    placingType: null,
    hoverCell: null,
  });

  const [ui, setUi] = useState({
    gold: INITIAL_GOLD,
    lives: INITIAL_HP,
    score: 0,
    wave: 0,
    totalWaves: WAVE_CONFIGS.length,
    phase: 'prep',
    selectedTower: null,
    placingType: null,
  });

  const rafRef = useRef(null);

  const syncUi = useCallback(() => {
    const s = stateRef.current;
    setUi({
      gold: s.gold,
      lives: s.lives,
      score: s.score,
      wave: s.wave,
      totalWaves: WAVE_CONFIGS.length,
      phase: s.phase,
      selectedTower: s.selectedTower ? {
        id: s.selectedTower.id,
        type: s.selectedTower.type,
        level: s.selectedTower.level,
        kills: s.selectedTower.kills,
        upgradeCost: s.selectedTower.getUpgradeCost(),
      } : null,
      placingType: s.placingType,
    });
  }, []);

  const startWave = useCallback(() => {
    const s = stateRef.current;
    if (s.phase !== 'prep') return;
    const cfg = WAVE_CONFIGS[s.wave];
    if (!cfg) return;
    s.spawnQueue = Array(cfg.count).fill(cfg);
    s.spawnTimer = 0;
    s.waveActive = true;
    s.phase = 'wave';
    syncUi();
  }, [syncUi]);

  const setPlacing = useCallback((type) => {
    const s = stateRef.current;
    s.placingType = type;
    s.selectedTower = null;
    syncUi();
  }, [syncUi]);

  const cancelPlacing = useCallback(() => {
    stateRef.current.placingType = null;
    syncUi();
  }, [syncUi]);

  const sellTower = useCallback(() => {
    const s = stateRef.current;
    if (!s.selectedTower) return;
    const idx = s.towers.indexOf(s.selectedTower);
    if (idx >= 0) {
      s.gold += Math.round(s.selectedTower.getCost() * 0.5);
      s.towers.splice(idx, 1);
      s.selectedTower = null;
      syncUi();
    }
  }, [syncUi]);

  const upgradeTower = useCallback(() => {
    const s = stateRef.current;
    if (!s.selectedTower) return;
    const cost = s.selectedTower.getUpgradeCost();
    if (s.gold < cost || s.selectedTower.level >= 3) return;
    s.gold -= cost;
    s.selectedTower.upgrade();
    syncUi();
  }, [syncUi]);

  const handleCanvasClick = useCallback((e) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const mx = (e.clientX - rect.left) * scaleX;
    const my = (e.clientY - rect.top) * scaleY;
    const col = Math.floor(mx / CELL_SIZE);
    const row = Math.floor(my / CELL_SIZE);
    const s = stateRef.current;

    if (s.placingType) {
      if (!canPlaceAt(col, row, s.towers)) return;
      const cost = TOWER_TYPES[s.placingType].cost;
      if (s.gold < cost) return;
      s.gold -= cost;
      s.towers.push(new Tower(col, row, s.placingType));
      s.placingType = null;
      syncUi();
      return;
    }

    // select tower
    const tower = s.towers.find(t => t.col === col && t.row === row);
    s.selectedTower = tower || null;
    syncUi();
  }, [canvasRef, syncUi]);

  const handleCanvasMove = useCallback((e) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const mx = (e.clientX - rect.left) * scaleX;
    const my = (e.clientY - rect.top) * scaleY;
    stateRef.current.hoverCell = {
      col: Math.floor(mx / CELL_SIZE),
      row: Math.floor(my / CELL_SIZE),
    };
  }, [canvasRef]);

  // gameloop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    function loop() {
      const s = stateRef.current;
      if (s.phase === 'gameover' || s.phase === 'victory') {
        draw(ctx, s);
        rafRef.current = requestAnimationFrame(loop);
        return;
      }

      s.frame++;

      // spawn
      if (s.waveActive && s.spawnQueue.length > 0) {
        s.spawnTimer--;
        if (s.spawnTimer <= 0) {
          s.enemies.push(new Enemy(s.spawnQueue.shift()));
          s.spawnTimer = s.spawnInterval;
        }
      }

      // update enemies
      for (const e of s.enemies) e.update();

      // collect dead/reached
      const killed = s.enemies.filter(e => e.dead);
      for (const e of killed) {
        s.gold += e.reward;
        s.score += e.reward * 10;
        // find tower that killed
        const tower = s.towers.find(t => t.target && t.target.id === e.id);
        if (tower) tower.kills++;
        // particle
        addParticles(s.particles, e.x, e.y, e.color);
      }

      const reached = s.enemies.filter(e => e.reachedEnd);
      for (const _ of reached) {
        s.lives = Math.max(0, s.lives - 1);
      }

      s.enemies = s.enemies.filter(e => !e.dead && !e.reachedEnd);

      // towers fire
      for (const t of s.towers) t.update(s.enemies, s.projectiles);

      // projectiles
      for (const p of s.projectiles) p.update(s.enemies);
      s.projectiles = s.projectiles.filter(p => !p.done);

      // particles
      for (const p of s.particles) { p.life--; p.x += p.vx; p.y += p.vy; }
      s.particles = s.particles.filter(p => p.life > 0);

      // wave over?
      if (s.waveActive && s.spawnQueue.length === 0 && s.enemies.length === 0) {
        s.waveActive = false;
        s.wave++;
        if (s.wave >= WAVE_CONFIGS.length) {
          s.phase = 'victory';
        } else {
          s.phase = 'prep';
          s.gold += 30; // inter-wave bonus
        }
        syncUi();
      }

      if (s.lives <= 0) {
        s.phase = 'gameover';
        syncUi();
      }

      draw(ctx, s);
      rafRef.current = requestAnimationFrame(loop);
    }

    rafRef.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafRef.current);
  }, [canvasRef, syncUi]);

  function draw(ctx, s) {
    ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    drawMap(ctx);

    if (s.hoverCell && s.placingType) {
      const { col, row } = s.hoverCell;
      drawHover(ctx, col, row, canPlaceAt(col, row, s.towers));
    }

    for (const t of s.towers) t.draw(ctx, t === s.selectedTower);
    for (const p of s.projectiles) p.draw(ctx);
    for (const e of s.enemies) e.draw(ctx);

    // particles
    for (const p of s.particles) {
      ctx.globalAlpha = p.life / 20;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = p.color;
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  return { ui, startWave, setPlacing, cancelPlacing, sellTower, upgradeTower, handleCanvasClick, handleCanvasMove };
}

function canPlaceAt(col, row, towers) {
  if (col < 0 || row < 0 || col >= COLS || row >= ROWS) return false;
  if (pathSet.has(`${col},${row}`)) return false;
  if (towers.some(t => t.col === col && t.row === row)) return false;
  return true;
}

function addParticles(particles, x, y, color) {
  for (let i = 0; i < 8; i++) {
    const angle = (Math.PI * 2 * i) / 8;
    particles.push({
      x, y, color,
      vx: Math.cos(angle) * (1 + Math.random() * 2),
      vy: Math.sin(angle) * (1 + Math.random() * 2),
      r: 3 + Math.random() * 3,
      life: 15 + Math.random() * 10,
    });
  }
}
