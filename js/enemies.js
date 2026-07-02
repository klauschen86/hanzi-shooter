// ============================================================
// enemies.js - 敌人系统（4 种类型 + BOSS）
// ============================================================

class Enemy {
    constructor(type, x, y, gameLevel) {
        this.type = type;  // 'basic' | 'ufo' | 'armored' | 'boss'
        this.x = x;
        this.y = y;
        this.gameLevel = gameLevel;
        this.hitFlash = 0;
        this.bouncePhase = Math.random() * Math.PI * 2;
        this.dyingFrame = 0;

        // 根据类型设置属性
        this.setupType();
    }

    setupType() {
        const configs = {
            basic:   { size: 32, hp: 1, color: '#66BB6A', speed: 0.3, points: 10 },
            ufo:     { size: 36, hp: 1, color: '#FFD54F', speed: 0.6, points: 20 },
            armored: { size: 40, hp: 2, color: '#78909C', speed: 0.35, points: 30 },
            boss:    { size: 64, hp: 3, color: '#EF5350', speed: 0.25, points: 100 }
        };
        const cfg = configs[this.type] || configs.basic;
        this.size = cfg.size;
        this.maxHp = cfg.hp;
        this.hp = cfg.hp;
        this.color = cfg.color;
        this.baseSpeed = cfg.speed;
        this.points = cfg.points;

        // 等级影响速度
        this.speed = this.baseSpeed * (1 + (this.gameLevel - 1) * 0.15);
    }

    update() {
        if (this.dyingFrame > 0) {
            this.dyingFrame++;
            return null;
        }
        this.y += this.speed;
        this.bouncePhase += 0.08;
        this.x += Math.sin(this.bouncePhase) * 0.5;
        if (this.hitFlash > 0) this.hitFlash--;
        return null;
    }

    hit(damage) {
        this.hp -= damage;
        this.hitFlash = 6;
        if (this.hp <= 0) {
            this.dyingFrame = 1;
            return true; // 击杀
        }
        return false;
    }

    draw(ctx) {
        ctx.save();

        // 死亡动画
        if (this.dyingFrame > 0) {
            const t = this.dyingFrame / 12;
            ctx.globalAlpha = Math.max(0, 1 - t);
            ctx.translate(this.x, this.y);
            ctx.rotate(t * Math.PI);
            ctx.scale(1 + t, 1 + t);
            ctx.translate(-this.x, -this.y);
            if (this.dyingFrame > 12) {
                ctx.restore();
                return;
            }
        }

        const x = this.x;
        const y = this.y;
        const s = this.size;

        // 受击闪烁
        const flashColor = this.hitFlash > 0 ? '#fff' : this.color;

        try {
            if (this.type === 'ufo') {
                this.drawUFO(ctx, x, y, s, flashColor);
            } else if (this.type === 'armored') {
                this.drawArmored(ctx, x, y, s, flashColor);
            } else if (this.type === 'boss') {
                this.drawBoss(ctx, x, y, s, flashColor);
            } else {
                this.drawBasic(ctx, x, y, s, flashColor);
            }
        } catch (e) {
            console.error('[Enemy] draw 出错', this.type, e);
        }

        ctx.restore();
    }

    // 基础小怪：圆润几何形 + 大眼睛
    drawBasic(ctx, x, y, s, color) {
        // 身体（圆形）
        const grad = ctx.createRadialGradient(x - s / 4, y - s / 4, 2, x, y, s / 2);
        grad.addColorStop(0, this.lightenColor(color));
        grad.addColorStop(1, color);
        ctx.fillStyle = grad;
        ctx.strokeStyle = this.darkenColor(color);
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(x, y, s / 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // 大眼睛
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.arc(x - 6, y - 3, 7, 0, Math.PI * 2);
        ctx.arc(x + 6, y - 3, 7, 0, Math.PI * 2);
        ctx.fill();
        // 瞳孔
        ctx.fillStyle = '#000';
        ctx.beginPath();
        ctx.arc(x - 5, y - 2, 3, 0, Math.PI * 2);
        ctx.arc(x + 7, y - 2, 3, 0, Math.PI * 2);
        ctx.fill();
        // 嘴巴
        ctx.strokeStyle = '#000';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(x, y + 6, 5, 0, Math.PI);
        ctx.stroke();
    }

    // UFO：椭圆主体 + 圆顶
    drawUFO(ctx, x, y, s, color) {
        // 圆顶
        ctx.fillStyle = '#B3E5FC';
        ctx.strokeStyle = '#0288D1';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(x, y - 2, s / 3, Math.PI, 0);
        ctx.fill();
        ctx.stroke();
        // 主体（椭圆）
        ctx.fillStyle = color;
        ctx.strokeStyle = '#F57C00';
        ctx.beginPath();
        ctx.ellipse(x, y, s / 2, s / 5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // 底部灯光
        ctx.fillStyle = '#FFEB3B';
        for (let i = -2; i <= 2; i++) {
            ctx.beginPath();
            ctx.arc(x + i * 7, y + 2, 2, 0, Math.PI * 2);
            ctx.fill();
        }
    }

    // 装甲敌人：六边形
    drawArmored(ctx, x, y, s, color) {
        ctx.fillStyle = color;
        ctx.strokeStyle = '#37474F';
        ctx.lineWidth = 3;
        ctx.beginPath();
        for (let i = 0; i < 6; i++) {
            const angle = (i * Math.PI) / 3 - Math.PI / 2;
            const px = x + Math.cos(angle) * s / 2;
            const py = y + Math.sin(angle) * s / 2;
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // 铆钉
        ctx.fillStyle = '#B0BEC5';
        for (let i = 0; i < 6; i++) {
            const angle = (i * Math.PI) / 3 - Math.PI / 2;
            ctx.beginPath();
            ctx.arc(x + Math.cos(angle) * s / 3, y + Math.sin(angle) * s / 3, 3, 0, Math.PI * 2);
            ctx.fill();
        }
        // 眼睛
        ctx.fillStyle = '#EF5350';
        ctx.beginPath();
        ctx.arc(x - 7, y, 5, 0, Math.PI * 2);
        ctx.arc(x + 7, y, 5, 0, Math.PI * 2);
        ctx.fill();
        // 血条
        if (this.hp < this.maxHp) {
            this.drawHpBar(ctx, x, y - s / 2 - 8);
        }
    }

    // BOSS：大型组合体
    drawBoss(ctx, x, y, s, color) {
        // 外圈光环
        ctx.fillStyle = 'rgba(239, 83, 80, 0.2)';
        ctx.beginPath();
        ctx.arc(x, y, s / 2 + 6, 0, Math.PI * 2);
        ctx.fill();
        // 主体
        const grad = ctx.createRadialGradient(x, y, 5, x, y, s / 2);
        grad.addColorStop(0, '#FFCDD2');
        grad.addColorStop(0.5, color);
        grad.addColorStop(1, '#B71C1C');
        ctx.fillStyle = grad;
        ctx.strokeStyle = '#B71C1C';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(x, y, s / 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // 多眼睛
        ctx.fillStyle = '#fff';
        const eyes = [[-12, -5], [0, -10], [12, -5], [-6, 8], [6, 8]];
        for (const [ex, ey] of eyes) {
            ctx.beginPath();
            ctx.arc(x + ex, y + ey, 6, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.fillStyle = '#000';
        for (const [ex, ey] of eyes) {
            ctx.beginPath();
            ctx.arc(x + ex, y + ey, 3, 0, Math.PI * 2);
            ctx.fill();
        }
        // 触角
        ctx.strokeStyle = '#B71C1C';
        ctx.lineWidth = 3;
        ctx.lineCap = 'round';
        for (let i = -1; i <= 1; i += 2) {
            ctx.beginPath();
            ctx.moveTo(x + i * 8, y - s / 2);
            ctx.lineTo(x + i * 12, y - s / 2 - 10);
            ctx.stroke();
            ctx.fillStyle = '#FFEB3B';
            ctx.beginPath();
            ctx.arc(x + i * 12, y - s / 2 - 12, 4, 0, Math.PI * 2);
            ctx.fill();
        }
        // 血条
        this.drawHpBar(ctx, x, y - s / 2 - 12, s + 10);
    }

    drawHpBar(ctx, x, y, width = 30) {
        ctx.fillStyle = 'rgba(0,0,0,0.4)';
        ctx.fillRect(x - width / 2, y, width, 4);
        ctx.fillStyle = this.hp > 1 ? '#66BB6A' : '#EF5350';
        ctx.fillRect(x - width / 2, y, width * (this.hp / this.maxHp), 4);
    }

    isDying() {
        return this.dyingFrame > 0;
    }

    isDead() {
        return this.dyingFrame > 12;
    }

    isOffScreen(height) {
        return this.y > height;
    }

    lightenColor(color) {
        if (color.startsWith('#')) {
            const r = Math.min(255, parseInt(color.slice(1, 3), 16) + 40);
            const g = Math.min(255, parseInt(color.slice(3, 5), 16) + 40);
            const b = Math.min(255, parseInt(color.slice(5, 7), 16) + 40);
            return `rgb(${r},${g},${b})`;
        }
        return color;
    }

    darkenColor(color) {
        if (color.startsWith('#')) {
            const r = Math.max(0, parseInt(color.slice(1, 3), 16) - 50);
            const g = Math.max(0, parseInt(color.slice(3, 5), 16) - 50);
            const b = Math.max(0, parseInt(color.slice(5, 7), 16) - 50);
            return `rgb(${r},${g},${b})`;
        }
        return color;
    }
}

// 敌人工厂：根据游戏等级生成敌人
const EnemyFactory = {
    create(gameLevel) {
        const canvas = document.getElementById('game-canvas');
        const x = 80 + Math.random() * (canvas.width - 160);
        const y = -40;

        let type = 'basic';
        if (gameLevel >= 5 && Math.random() < 0.3) {
            type = 'armored';
        } else if (gameLevel >= 3 && Math.random() < 0.35) {
            type = 'ufo';
        } else if (gameLevel >= 2 && Math.random() < 0.2) {
            type = 'armored';
        }
        return new Enemy(type, x, y, gameLevel);
    },

    createBoss(gameLevel) {
        const canvas = document.getElementById('game-canvas');
        const x = canvas.width / 2;
        const y = -50;
        return new Enemy('boss', x, y, gameLevel);
    }
};
