import { CELL_SIZE, COLS, ROWS, PATH } from './constants.js';

const pathSet = new Set(PATH.map(([c, r]) => `${c},${r}`));

export function drawMap(ctx) {
  // background
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const isPath = pathSet.has(`${c},${r}`);
      ctx.fillStyle = isPath ? '#546e7a' : '#1b2a1e';
      ctx.fillRect(c * CELL_SIZE, r * CELL_SIZE, CELL_SIZE, CELL_SIZE);

      // grid line
      ctx.strokeStyle = isPath ? 'rgba(255,255,255,0.05)' : 'rgba(255,255,255,0.03)';
      ctx.lineWidth = 0.5;
      ctx.strokeRect(c * CELL_SIZE, r * CELL_SIZE, CELL_SIZE, CELL_SIZE);
    }
  }

  // path arrows
  ctx.fillStyle = 'rgba(255,255,255,0.15)';
  for (let i = 0; i < PATH.length - 1; i++) {
    const [c1, r1] = PATH[i];
    const [c2, r2] = PATH[i + 1];
    const x = c1 * CELL_SIZE + CELL_SIZE / 2;
    const y = r1 * CELL_SIZE + CELL_SIZE / 2;
    const angle = Math.atan2(r2 - r1, c2 - c1);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.beginPath();
    ctx.moveTo(6, 0);
    ctx.lineTo(-4, -4);
    ctx.lineTo(-4, 4);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // start/end markers
  const [sc, sr] = PATH[0];
  const [ec, er] = PATH[PATH.length - 1];
  ctx.fillStyle = '#66bb6a';
  ctx.font = 'bold 11px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('START', sc * CELL_SIZE + CELL_SIZE / 2, sr * CELL_SIZE + CELL_SIZE / 2);
  ctx.fillStyle = '#ef5350';
  ctx.fillText('END', ec * CELL_SIZE + CELL_SIZE / 2, er * CELL_SIZE + CELL_SIZE / 2);
}

export function drawHover(ctx, col, row, canPlace) {
  if (col < 0 || row < 0 || col >= COLS || row >= ROWS) return;
  ctx.fillStyle = canPlace ? 'rgba(100,200,100,0.25)' : 'rgba(200,50,50,0.25)';
  ctx.fillRect(col * CELL_SIZE, row * CELL_SIZE, CELL_SIZE, CELL_SIZE);
}
