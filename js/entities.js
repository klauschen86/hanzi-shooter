// ============================================================
// entities.js - 实体基类（玩家/敌人/子弹/粒子）
// ============================================================

// 粒子（爆炸碎片/特效）
class Particle {
    constructor(x, y, color, opts = {}) {
        this.x = x;
        this.y = y;
        this.vx = opts.vx || (Math.random() - 0.5) * 8;
        this.vy = opts.vy || (Math.random() - 0.5) * 8 - 2;
        this.color = color;
        this.size = opts.size || (3 + Math.random() * 4);
        this.life = opts.life || (30 + Math.random() * 20);
        this.maxLife = this.life;
        this.gravity = opts.gravity || 0.2;
        this.shape = opts.shape || 'circle'; // circle | star | square
    }

    update() {
        this.x += this.vx;
        this.y += this.vy;
        this.vy += this.gravity;
        this.vx *= 0.96;
        this.life--;
    }

    draw(ctx) {
        const alpha = Math.max(0, this.life / this.maxLife);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = this.color;
        if (this.shape === 'star') {
            this.drawStar(ctx, this.x, this.y, this.size);
        } else if (this.shape === 'square') {
            ctx.fillRect(this.x - this.size / 2, this.y - this.size / 2, this.size, this.size);
        } else {
            ctx.beginPath();
            ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.restore();
    }

    drawStar(ctx, cx, cy, r) {
        ctx.beginPath();
        for (let i = 0; i < 5; i++) {
            const angle = (i * 4 * Math.PI) / 5 - Math.PI / 2;
            const x = cx + Math.cos(angle) * r;
            const y = cy + Math.sin(angle) * r;
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
        }
        ctx.closePath();
        ctx.fill();
    }

    isDead() {
        return this.life <= 0;
    }
}

// 子弹
class Bullet {
    constructor(x, y, weaponLevel, targetX, targetY) {
        this.x = x;
        this.y = y;
        this.startX = x;
        this.startY = y;
        this.targetX = targetX;
        this.targetY = targetY;
        this.weaponLevel = weaponLevel;
        this.speed = 18;
        this.life = 60;
        this.hit = false;

        // 计算方向
        const dx = targetX - x;
        const dy = targetY - y;
        const dist = Math.sqrt(dx * dx + dy * dy) || 1;
        this.vx = (dx / dist) * this.speed;
        this.vy = (dy / dist) * this.speed;

        // 根据武器等级设置外观
        this.setupAppearance();
    }

    setupAppearance() {
        const configs = {
            1: { color: '#FFD54F', size: 6, type: 'dot' },
            2: { color: '#FF8A65', size: 7, type: 'double' },
            3: { color: '#EF5350', size: 10, type: 'laser' },
            4: { color: '#AB47BC', size: 12, type: 'plasma' },
            5: { color: 'rainbow', size: 16, type: 'rainbow' }
        };
        this.config = configs[this.weaponLevel] || configs[1];
    }

    update() {
        this.x += this.vx;
        this.y += this.vy;
        this.life--;

        // 拖尾粒子
        if (this.weaponLevel >= 3 && Math.random() < 0.5) {
            return new Particle(this.x, this.y, this.config.color, {
                vx: -this.vx * 0.1,
                vy: -this.vy * 0.1,
                size: 2 + Math.random() * 3,
                life: 15,
                gravity: 0
            });
        }
        return null;
    }

    draw(ctx) {
        ctx.save();
        const c = this.config;

        if (c.type === 'rainbow') {
            // 彩虹光柱
            const gradient = ctx.createLinearGradient(this.startX, this.startY, this.x, this.y);
            gradient.addColorStop(0, '#FF6B6B');
            gradient.addColorStop(0.2, '#FFD93D');
            gradient.addColorStop(0.4, '#6BCB77');
            gradient.addColorStop(0.6, '#4D96FF');
            gradient.addColorStop(0.8, '#9D4EDD');
            gradient.addColorStop(1, '#FF6B9D');
            ctx.strokeStyle = gradient;
            ctx.lineWidth = c.size;
            ctx.lineCap = 'round';
            ctx.shadowColor = '#fff';
            ctx.shadowBlur = 20;
            ctx.beginPath();
            ctx.moveTo(this.startX, this.startY);
            ctx.lineTo(this.x, this.y);
            ctx.stroke();
        } else if (c.type === 'laser') {
            // 激光束
            ctx.strokeStyle = c.color;
            ctx.lineWidth = c.size;
            ctx.lineCap = 'round';
            ctx.shadowColor = c.color;
            ctx.shadowBlur = 15;
            ctx.beginPath();
            ctx.moveTo(this.startX, this.startY);
            ctx.lineTo(this.x, this.y);
            ctx.stroke();
            // 内部亮线
            ctx.strokeStyle = '#fff';
            ctx.lineWidth = c.size * 0.4;
            ctx.beginPath();
            ctx.moveTo(this.startX, this.startY);
            ctx.lineTo(this.x, this.y);
            ctx.stroke();
        } else if (c.type === 'plasma') {
            // 等离子球
            ctx.shadowColor = c.color;
            ctx.shadowBlur = 25;
            ctx.fillStyle = c.color;
            ctx.beginPath();
            ctx.arc(this.x, this.y, c.size, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#fff';
            ctx.beginPath();
            ctx.arc(this.x, this.y, c.size * 0.5, 0, Math.PI * 2);
            ctx.fill();
        } else if (c.type === 'double') {
            // 双发子弹
            const perpX = -this.vy / this.speed * 4;
            const perpY = this.vx / this.speed * 4;
            ctx.fillStyle = c.color;
            ctx.shadowColor = c.color;
            ctx.shadowBlur = 10;
            ctx.beginPath();
            ctx.arc(this.x + perpX, this.y + perpY, c.size, 0, Math.PI * 2);
            ctx.arc(this.x - perpX, this.y - perpY, c.size, 0, Math.PI * 2);
            ctx.fill();
        } else {
            // 普通子弹
            ctx.fillStyle = c.color;
            ctx.shadowColor = c.color;
            ctx.shadowBlur = 8;
            ctx.beginPath();
            ctx.arc(this.x, this.y, c.size, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.restore();
    }

    isDead() {
        return this.life <= 0 || this.hit;
    }
}

// 玩家飞船
class Player {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.width = 50;
        this.height = 60;
        this.weaponLevel = 1;
        this.thrustPhase = 0;
    }

    update() {
        this.thrustPhase += 0.3;
    }

    draw(ctx) {
        ctx.save();
        const x = this.x;
        const y = this.y;

        // 火焰尾迹
        const flameLen = 15 + Math.sin(this.thrustPhase) * 5;
        const flameGrad = ctx.createLinearGradient(x, y + this.height / 2, x, y + this.height / 2 + flameLen);
        flameGrad.addColorStop(0, '#FF6F00');
        flameGrad.addColorStop(0.5, '#FFD54F');
        flameGrad.addColorStop(1, 'rgba(255, 213, 79, 0)');
        ctx.fillStyle = flameGrad;
        ctx.beginPath();
        ctx.moveTo(x - 10, y + this.height / 2);
        ctx.quadraticCurveTo(x, y + this.height / 2 + flameLen, x + 10, y + this.height / 2);
        ctx.closePath();
        ctx.fill();

        // 飞船主体（圆角矩形）
        const bodyGrad = ctx.createLinearGradient(x - this.width / 2, y, x + this.width / 2, y);
        bodyGrad.addColorStop(0, '#42A5F5');
        bodyGrad.addColorStop(0.5, '#1E88E5');
        bodyGrad.addColorStop(1, '#1565C0');
        ctx.fillStyle = bodyGrad;
        ctx.strokeStyle = '#0D47A1';
        ctx.lineWidth = 2;
        this.roundRect(ctx, x - this.width / 2, y - this.height / 2, this.width, this.height, 15);
        ctx.fill();
        ctx.stroke();

        // 机翼
        ctx.fillStyle = '#1976D2';
        this.roundRect(ctx, x - this.width / 2 - 8, y - 5, 12, 25, 6);
        ctx.fill();
        this.roundRect(ctx, x + this.width / 2 - 4, y - 5, 12, 25, 6);
        ctx.fill();

        // 舷窗（圆形）
        ctx.fillStyle = '#81D4FA';
        ctx.beginPath();
        ctx.arc(x, y - 5, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#0D47A1';
        ctx.lineWidth = 2;
        ctx.stroke();
        // 舷窗高光
        ctx.fillStyle = 'rgba(255,255,255,0.6)';
        ctx.beginPath();
        ctx.arc(x - 3, y - 8, 4, 0, Math.PI * 2);
        ctx.fill();

        // 顶部尖头
        ctx.fillStyle = '#FFD54F';
        ctx.beginPath();
        ctx.moveTo(x, y - this.height / 2 - 5);
        ctx.lineTo(x - 8, y - this.height / 2 + 5);
        ctx.lineTo(x + 8, y - this.height / 2 + 5);
        ctx.closePath();
        ctx.fill();

        ctx.restore();
    }

    roundRect(ctx, x, y, w, h, r) {
        ctx.beginPath();
        ctx.moveTo(x + r, y);
        ctx.arcTo(x + w, y, x + w, y + h, r);
        ctx.arcTo(x + w, y + h, x, y + h, r);
        ctx.arcTo(x, y + h, x, y, r);
        ctx.arcTo(x, y, x + w, y, r);
        ctx.closePath();
    }

    getMuzzlePosition() {
        return { x: this.x, y: this.y - this.height / 2 };
    }
}
