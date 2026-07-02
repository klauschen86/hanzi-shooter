// ============================================================
// renderer.js - Canvas 渲染层（背景/题目/选项/实体）
// ============================================================
const Renderer = {
    canvas: null,
    ctx: null,
    width: 900,
    height: 700,
    clouds: [],
    stars: [],
    bgPhase: 0,
    currentBgTheme: 'day', // day | dusk | night
    screenShake: 0,

    init() {
        this.canvas = document.getElementById('game-canvas');
        this.ctx = this.canvas.getContext('2d');
        this.width = this.canvas.width;
        this.height = this.canvas.height;
        this.initClouds();
        this.initStars();
    },

    initClouds() {
        this.clouds = [];
        for (let i = 0; i < 5; i++) {
            this.clouds.push({
                x: Math.random() * this.width,
                y: 30 + Math.random() * 150,
                size: 30 + Math.random() * 40,
                speed: 0.2 + Math.random() * 0.3
            });
        }
    },

    initStars() {
        this.stars = [];
        for (let i = 0; i < 50; i++) {
            this.stars.push({
                x: Math.random() * this.width,
                y: Math.random() * this.height * 0.6,
                size: 1 + Math.random() * 2,
                twinkle: Math.random() * Math.PI * 2
            });
        }
    },

    // 根据等级设置背景主题
    setThemeForLevel(level) {
        if (level >= 4) this.currentBgTheme = 'night';
        else if (level >= 2) this.currentBgTheme = 'dusk';
        else this.currentBgTheme = 'day';
    },

    // 触发屏幕震动
    triggerShake(intensity = 8) {
        this.screenShake = intensity;
    },

    // ============================================================
    // 主渲染方法
    // ============================================================
    render(state) {
        const ctx = this.ctx;
        this.bgPhase += 0.01;

        // 屏幕震动偏移
        let shakeX = 0, shakeY = 0;
        if (this.screenShake > 0) {
            shakeX = (Math.random() - 0.5) * this.screenShake;
            shakeY = (Math.random() - 0.5) * this.screenShake;
            this.screenShake *= 0.85;
            if (this.screenShake < 0.5) this.screenShake = 0;
        }

        ctx.save();
        ctx.translate(shakeX, shakeY);

        // 1. 背景
        this.drawBackground(ctx);

        // 2. 游戏中渲染
        if (state.status === 'playing') {
            // 实体（每个实体独立 try/catch，单个出错不影响整体）
            if (state.enemies) {
                state.enemies.forEach(e => {
                    try { e.draw(ctx); } catch (err) { console.error('[Render] enemy draw 出错', err); }
                });
            }
            if (state.bullets) {
                state.bullets.forEach(b => {
                    try { b.draw(ctx); } catch (err) { console.error('[Render] bullet draw 出错', err); }
                });
            }
            if (state.particles) {
                state.particles.forEach(p => {
                    try { p.draw(ctx); } catch (err) { /* 粒子出错静默 */ }
                });
            }
            if (state.player) {
                try { state.player.draw(ctx); } catch (err) { console.error('[Render] player draw 出错', err); }
            }

            // 题目和选项
            if (state.currentQuestion) {
                try {
                    this.drawQuestion(ctx, state.currentQuestion, state.optionButtons || []);
                } catch (err) {
                    console.error('[Render] question draw 出错', err);
                }
            }
        }

        ctx.restore();
    },

    // ============================================================
    // 背景渲染
    // ============================================================
    drawBackground(ctx) {
        // 渐变天空
        const grad = ctx.createLinearGradient(0, 0, 0, this.height);
        if (this.currentBgTheme === 'day') {
            grad.addColorStop(0, '#4FC3F7');
            grad.addColorStop(0.5, '#B3E5FC');
            grad.addColorStop(1, '#E1F5FE');
        } else if (this.currentBgTheme === 'dusk') {
            grad.addColorStop(0, '#5C6BC0');
            grad.addColorStop(0.5, '#FF8A65');
            grad.addColorStop(1, '#FFCC80');
        } else {
            grad.addColorStop(0, '#1A237E');
            grad.addColorStop(0.5, '#283593');
            grad.addColorStop(1, '#3949AB');
        }
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, this.width, this.height);

        // 星星（夜晚/黄昏显示）
        if (this.currentBgTheme !== 'day') {
            ctx.fillStyle = this.currentBgTheme === 'night' ? '#FFF9C4' : 'rgba(255,255,255,0.6)';
            for (const s of this.stars) {
                const alpha = (Math.sin(this.bgPhase * 3 + s.twinkle) + 1) / 2;
                ctx.globalAlpha = alpha;
                ctx.beginPath();
                ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
                ctx.fill();
            }
            ctx.globalAlpha = 1;
        }

        // 云朵（白天/黄昏显示）
        if (this.currentBgTheme !== 'night') {
            ctx.fillStyle = this.currentBgTheme === 'day'
                ? 'rgba(255,255,255,0.85)'
                : 'rgba(255,224,178,0.6)';
            for (const c of this.clouds) {
                c.x += c.speed;
                if (c.x > this.width + 60) c.x = -60;
                this.drawCloud(ctx, c.x, c.y, c.size);
            }
        }

        // 底部草地
        const grassGrad = ctx.createLinearGradient(0, this.height - 50, 0, this.height);
        grassGrad.addColorStop(0, '#81C784');
        grassGrad.addColorStop(1, '#388E3C');
        ctx.fillStyle = grassGrad;
        ctx.fillRect(0, this.height - 50, this.width, 50);

        // 草地纹理
        ctx.strokeStyle = '#2E7D32';
        ctx.lineWidth = 2;
        for (let i = 0; i < this.width; i += 15) {
            ctx.beginPath();
            ctx.moveTo(i, this.height - 50);
            ctx.lineTo(i + 3, this.height - 55);
            ctx.stroke();
        }
    },

    drawCloud(ctx, x, y, size) {
        ctx.beginPath();
        ctx.arc(x, y, size * 0.5, 0, Math.PI * 2);
        ctx.arc(x + size * 0.4, y - size * 0.1, size * 0.4, 0, Math.PI * 2);
        ctx.arc(x + size * 0.8, y, size * 0.45, 0, Math.PI * 2);
        ctx.arc(x + size * 0.4, y + size * 0.15, size * 0.5, 0, Math.PI * 2);
        ctx.fill();
    },

    // ============================================================
    // 题目和选项渲染
    // ============================================================
    drawQuestion(ctx, question, optionButtons) {
        const centerY = 280;

        // 题目面板背景
        ctx.save();
        const panelW = 560;
        const panelH = 140;
        const panelX = (this.width - panelW) / 2;
        const panelY = centerY - panelH / 2 - 30;

        // 圆角面板
        ctx.fillStyle = 'rgba(255,255,255,0.95)';
        ctx.strokeStyle = '#4FC3F7';
        ctx.lineWidth = 3;
        ctx.shadowColor = 'rgba(0,0,0,0.15)';
        ctx.shadowBlur = 10;
        ctx.shadowOffsetY = 4;
        this.roundRect(ctx, panelX, panelY, panelW, panelH, 20);
        ctx.fill();
        ctx.stroke();
        ctx.shadowBlur = 0;
        ctx.shadowOffsetY = 0;

        // 题目类型标签
        const typeLabel = question.type === 'char' ? '看拼音选字' : '看字选拼音';
        ctx.fillStyle = '#0288D1';
        ctx.font = 'bold 14px "PingFang SC", "Microsoft YaHei", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(typeLabel, this.width / 2, panelY + 22);

        // 题目内容
        if (question.type === 'char') {
            // 看拼音选字：显示拼音 + 上下文填空
            // 拼音
            ctx.fillStyle = '#7B1FA2';
            ctx.font = 'bold 32px "PingFang SC", "Microsoft YaHei", sans-serif';
            ctx.fillText(question.pinyin, this.width / 2, panelY + 60);

            // 上下文
            if (question.context) {
                ctx.fillStyle = '#37474F';
                ctx.font = '24px "PingFang SC", "Microsoft YaHei", sans-serif';
                ctx.fillText(question.context, this.width / 2, panelY + 100);

                // 诗句出处
                if (question.contextInfo) {
                    ctx.fillStyle = '#78909C';
                    ctx.font = '12px "PingFang SC", "Microsoft YaHei", sans-serif';
                    ctx.fillText('—— ' + question.contextInfo, this.width / 2, panelY + 122);
                }
            } else {
                ctx.fillStyle = '#78909C';
                ctx.font = '16px "PingFang SC", "Microsoft YaHei", sans-serif';
                ctx.fillText('请选出与拼音对应的汉字', this.width / 2, panelY + 100);
            }
        } else {
            // 看字选拼音：显示字 + 上下文（多音字必带）
            // 字（大号显示）
            ctx.fillStyle = '#E53935';
            ctx.font = 'bold 48px "PingFang SC", "Microsoft YaHei", sans-serif';
            ctx.fillText(question.char, this.width / 2, panelY + 70);

            // 上下文
            if (question.context) {
                ctx.fillStyle = '#37474F';
                ctx.font = '20px "PingFang SC", "Microsoft YaHei", sans-serif';
                ctx.fillText(question.context, this.width / 2, panelY + 108);

                if (question.contextInfo) {
                    ctx.fillStyle = '#78909C';
                    ctx.font = '12px "PingFang SC", "Microsoft YaHei", sans-serif';
                    ctx.fillText('—— ' + question.contextInfo, this.width / 2, panelY + 126);
                }
            } else if (question.isPolyphone) {
                ctx.fillStyle = '#FF6F00';
                ctx.font = '14px "PingFang SC", "Microsoft YaHei", sans-serif';
                ctx.fillText('多音字', this.width / 2, panelY + 100);
            }
        }

        ctx.restore();

        // 绘制选项按钮（4 个）
        for (const btn of optionButtons) {
            this.drawOptionButton(ctx, btn);
        }
    },

    drawOptionButton(ctx, btn) {
        ctx.save();

        // 按钮背景
        const bgColors = {
            normal: { fill: '#fff', stroke: '#4FC3F7', text: '#37474F' },
            hover: { fill: '#E1F5FE', stroke: '#0288D1', text: '#01579B' },
            correct: { fill: '#A5D6A7', stroke: '#388E3C', text: '#1B5E20' },
            wrong: { fill: '#EF9A9A', stroke: '#C62828', text: '#B71C1C' }
        };
        const colors = bgColors[btn.state] || bgColors.normal;

        ctx.fillStyle = colors.fill;
        ctx.strokeStyle = colors.stroke;
        ctx.lineWidth = 3;
        ctx.shadowColor = 'rgba(0,0,0,0.15)';
        ctx.shadowBlur = 8;
        ctx.shadowOffsetY = 3;
        this.roundRect(ctx, btn.x, btn.y, btn.w, btn.h, 16);
        ctx.fill();
        ctx.stroke();
        ctx.shadowBlur = 0;
        ctx.shadowOffsetY = 0;

        // 选项文字
        ctx.fillStyle = colors.text;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        if (btn.questionType === 'char') {
            // 汉字选项：大号
            ctx.font = 'bold 36px "PingFang SC", "Microsoft YaHei", sans-serif';
            ctx.fillText(btn.text, btn.x + btn.w / 2, btn.y + btn.h / 2);
        } else {
            // 拼音选项：中号
            ctx.font = 'bold 28px "PingFang SC", "Microsoft YaHei", sans-serif';
            ctx.fillText(btn.text, btn.x + btn.w / 2, btn.y + btn.h / 2);
        }

        ctx.restore();
    },

    roundRect(ctx, x, y, w, h, r) {
        ctx.beginPath();
        ctx.moveTo(x + r, y);
        ctx.arcTo(x + w, y, x + w, y + h, r);
        ctx.arcTo(x + w, y + h, x, y + h, r);
        ctx.arcTo(x, y + h, x, y, r);
        ctx.arcTo(x, y, x + w, y, r);
        ctx.closePath();
    },

    // ============================================================
    // 命中检查（点击坐标是否在按钮内）
    // ============================================================
    hitTest(x, y, optionButtons) {
        for (const btn of optionButtons) {
            if (x >= btn.x && x <= btn.x + btn.w &&
                y >= btn.y && y <= btn.y + btn.h) {
                return btn;
            }
        }
        return null;
    }
};
