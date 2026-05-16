import { CELL_SIZE, PATH, TOWER_TYPES } from './constants.js';

let nextId = 0;
const uid = () => ++nextId;

export class Enemy {
  constructor(config) {
    this.id = uid();
    this.pathIndex = 0;
    const [startCol, startRow] = PATH[0];
    this.x = startCol * CELL_SIZE + CELL_SIZE / 2;
    this.y = startRow * CELL_SIZE + CELL_SIZE / 2;
    this.hp = config.hp;
    this.maxHp = config.hp;
    this.speed = config.speed;
    this.baseSpeed = config.speed;
    this.reward = config.reward;
    this.color = config.color;
    this.radius = 14;
    this.dead = false;
    this.reachedEnd = false;
    this.slowTimer = 0;
  }

  update() {
    if (this.slowTimer > 0) {
      this.slowTimer--;
    } else {
      this.speed = this.baseSpeed;
    }

    if (this.pathIndex >= PATH.length - 1) {
      this.reachedEnd = true;
      return;
    }

    const [targetCol, targetRow] = PATH[this.pathIndex + 1];
    const tx = targetCol * CELL_SIZE + CELL_SIZE / 2;
    const ty = targetRow * CELL_SIZE + CELL_SIZE / 2;
    const dx = tx - this.x;
    const dy = ty - this.y;
    const dist = Math.sqrt(dx * dx + dy * dy);

    if (dist < this.speed) {
      this.x = tx;
      this.y = ty;
      this.pathIndex++;
    } else {
      this.x += (dx / dist) * this.speed;
      this.y += (dy / dist) * this.speed;
    }
  }

  applyHit(damage, slowFactor, slowDuration) {
    this.hp -= damage;
    if (slowFactor && slowDuration) {
      this.speed = this.baseSpeed * slowFactor;
      this.slowTimer = slowDuration;
    }
    if (this.hp <= 0) this.dead = true;
  }

  draw(ctx) {
    // body
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
    ctx.fillStyle = this.color;
    ctx.fill();
    if (this.slowTimer > 0) {
      ctx.strokeStyle = '#b39ddb';
      ctx.lineWidth = 3;
      ctx.stroke();
    }

    // hp bar
    const barW = 28;
    const barH = 4;
    const bx = this.x - barW / 2;
    const by = this.y - this.radius - 8;
    ctx.fillStyle = '#333';
    ctx.fillRect(bx, by, barW, barH);
    ctx.fillStyle = this.hp / this.maxHp > 0.5 ? '#66bb6a' : this.hp / this.maxHp > 0.25 ? '#ffa726' : '#ef5350';
    ctx.fillRect(bx, by, barW * (this.hp / this.maxHp), barH);
  }
}

export class Tower {
  constructor(col, row, type) {
    this.id = uid();
    this.col = col;
    this.row = row;
    this.x = col * CELL_SIZE + CELL_SIZE / 2;
    this.y = row * CELL_SIZE + CELL_SIZE / 2;
    this.type = type;
    const cfg = TOWER_TYPES[type];
    this.damage = cfg.damage;
    this.range = cfg.range * CELL_SIZE;
    this.fireRate = cfg.fireRate;
    this.cooldown = 0;
    this.color = cfg.color;
    this.level = 1;
    this.kills = 0;
    this.target = null;
  }

  upgrade() {
    this.damage = Math.round(this.damage * 1.4);
    this.range *= 1.1;
    this.fireRate = Math.max(20, Math.round(this.fireRate * 0.85));
    this.level++;
  }

  getCost() {
    return TOWER_TYPES[this.type].cost;
  }

  getUpgradeCost() {
    return Math.round(TOWER_TYPES[this.type].cost * 0.6 * this.level);
  }

  update(enemies, projectiles) {
    if (this.cooldown > 0) { this.cooldown--; return; }

    // pick target: lowest pathIndex closest to end
    let best = null;
    for (const e of enemies) {
      if (e.dead || e.reachedEnd) continue;
      const dx = e.x - this.x;
      const dy = e.y - this.y;
      if (dx * dx + dy * dy <= this.range * this.range) {
        if (!best || e.pathIndex > best.pathIndex) best = e;
      }
    }

    if (!best) return;
    this.target = best;

    const cfg = TOWER_TYPES[this.type];
    projectiles.push(new Projectile(
      this.x, this.y, best,
      this.damage,
      cfg.projectileColor,
      cfg.projectileSpeed,
      this.type === 'splash' ? cfg.splashRadius * CELL_SIZE : 0,
      this.type === 'slow' ? cfg.slowFactor : 0,
      this.type === 'slow' ? cfg.slowDuration : 0,
    ));
    this.cooldown = this.fireRate;
  }

  draw(ctx, selected) {
    const s = CELL_SIZE;
    const x = this.col * s;
    const y = this.row * s;

    // range circle if selected
    if (selected) {
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.range, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255,255,255,0.05)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.3)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    // base
    ctx.fillStyle = '#37474f';
    ctx.fillRect(x + 6, y + 6, s - 12, s - 12);

    // turret
    ctx.beginPath();
    ctx.arc(this.x, this.y, 12, 0, Math.PI * 2);
    ctx.fillStyle = this.color;
    ctx.fill();

    // barrel direction toward target
    if (this.target && !this.target.dead) {
      const dx = this.target.x - this.x;
      const dy = this.target.y - this.y;
      const angle = Math.atan2(dy, dx);
      ctx.save();
      ctx.translate(this.x, this.y);
      ctx.rotate(angle);
      ctx.fillStyle = '#90a4ae';
      ctx.fillRect(0, -3, 18, 6);
      ctx.restore();
    }

    // level indicator
    if (this.level > 1) {
      ctx.fillStyle = '#ffd54f';
      ctx.font = 'bold 10px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('★'.repeat(this.level - 1), this.x, y + 10);
    }
  }
}

export class Projectile {
  constructor(x, y, target, damage, color, speed, splashRadius, slowFactor, slowDuration) {
    this.id = uid();
    this.x = x;
    this.y = y;
    this.target = target;
    this.damage = damage;
    this.color = color;
    this.speed = speed;
    this.splashRadius = splashRadius || 0;
    this.slowFactor = slowFactor || 0;
    this.slowDuration = slowDuration || 0;
    this.done = false;
    this.radius = 5;
  }

  update(enemies) {
    if (this.done) return;
    if (this.target.dead || this.target.reachedEnd) { this.done = true; return; }

    const dx = this.target.x - this.x;
    const dy = this.target.y - this.y;
    const dist = Math.sqrt(dx * dx + dy * dy);

    if (dist < this.speed) {
      this.hit(enemies);
    } else {
      this.x += (dx / dist) * this.speed;
      this.y += (dy / dist) * this.speed;
    }
  }

  hit(enemies) {
    this.done = true;
    if (this.splashRadius > 0) {
      for (const e of enemies) {
        if (e.dead || e.reachedEnd) continue;
        const dx = e.x - this.x;
        const dy = e.y - this.y;
        if (dx * dx + dy * dy <= this.splashRadius * this.splashRadius) {
          e.applyHit(this.damage, this.slowFactor, this.slowDuration);
        }
      }
    } else {
      if (!this.target.dead) {
        this.target.applyHit(this.damage, this.slowFactor, this.slowDuration);
      }
    }
  }

  draw(ctx) {
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
    ctx.fillStyle = this.color;
    ctx.fill();
  }
}
