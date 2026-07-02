// ============================================================
// game.js - 游戏状态机与核心逻辑
// ============================================================
const Game = {
    // 游戏状态
    state: {
        status: 'menu',        // menu | playing | paused | gameover
        score: 0,
        level: 1,
        combo: 0,
        maxCombo: 0,
        enemies: [],
        bullets: [],
        particles: [],
        player: null,
        currentQuestion: null,
        optionButtons: [],
        waitingForAnswer: true,
        shooting: false,
        shootCooldown: 0,
        grade: '1',
        mode: 'mixed',
        stats: { correct: 0, wrong: 0, maxLevel: 1, maxCombo: 0 },
        correctCount: 0,        // 答对计数（每 10 题触发 BOSS）
        enemySpawnTimer: 0,
        enemySpawnInterval: 180, // 帧数（约 3 秒）
        bossActive: false,
        lastTime: 0,
        answerLock: false,      // 答题锁（防止重复点击）
        pendingNewQuestion: false  // 待生成新题标志（暂停时排队）
    },

    // 选项按钮布局
    optionLayout: [],

    // ============================================================
    // 初始化游戏
    // ============================================================
    startGame(grade, mode) {
        this.state = {
            status: 'playing',
            score: 0,
            level: 1,
            combo: 0,
            maxCombo: 0,
            enemies: [],
            bullets: [],
            particles: [],
            player: new Player(Renderer.width / 2, Renderer.height - 80),
            currentQuestion: null,
            optionButtons: [],
            waitingForAnswer: true,
            shooting: false,
            shootCooldown: 0,
            grade: grade,
            mode: mode,
            stats: { correct: 0, wrong: 0, maxLevel: 1, maxCombo: 0 },
            correctCount: 0,
            enemySpawnTimer: 60,
            enemySpawnInterval: 180,
            bossActive: false,
            lastTime: 0,
            answerLock: false,
            pendingNewQuestion: false
        };
        Renderer.setThemeForLevel(1);
        UI.hideAll();
        UI.showHUD();
        Audio.init();
        Audio.resume();
        Audio.startBGM();

        // 生成第一道题
        this.generateNewQuestion();
    },

    // ============================================================
    // 生成新题目
    // ============================================================
    async generateNewQuestion() {
        // 状态不是 playing 时也解锁，防止卡死
        if (this.state.status !== 'playing') {
            console.log('[Quiz] generateNewQuestion 跳过：status =', this.state.status);
            this.state.answerLock = false;
            return;
        }
        try {
            const question = Quiz.generate(this.state.grade, this.state.mode);
            if (!question) {
                console.error('[Quiz] 题目生成返回 null，500ms 后重试');
                this.state.answerLock = false;
                setTimeout(() => this.generateNewQuestion(), 500);
                return;
            }
            this.state.currentQuestion = question;
            this.state.waitingForAnswer = true;
            this.state.answerLock = false;
            this.state.answerLockTime = 0;
            this.createOptionButtons(question);
            console.log('[Quiz] 新题目生成成功：', question.type, question.answer);
        } catch (e) {
            console.error('[Quiz] 生成题目出错', e);
            this.state.answerLock = false;
            setTimeout(() => this.generateNewQuestion(), 500);
        }
    },

    // 创建选项按钮（4 个，分布在屏幕中部）
    createOptionButtons(question) {
        const btnW = 130;
        const btnH = 90;
        const gap = 20;
        const totalW = btnW * 4 + gap * 3;
        const startX = (Renderer.width - totalW) / 2;
        const y = 420;

        this.state.optionButtons = question.options.map((text, i) => ({
            text: text,
            x: startX + i * (btnW + gap),
            y: y,
            w: btnW,
            h: btnH,
            state: 'normal',
            questionType: question.type,
            isAnswer: text === question.answer
        }));
    },

    // ============================================================
    // 处理点击
    // ============================================================
    handleClick(x, y) {
        if (this.state.status !== 'playing' || this.state.answerLock) return;

        // 检查是否点击了选项按钮
        const btn = Renderer.hitTest(x, y, this.state.optionButtons);
        if (btn) {
            this.answerQuestion(btn);
        }
    },

    // 处理鼠标移动（hover 效果）
    handleMouseMove(x, y) {
        if (this.state.status !== 'playing') return;
        for (const btn of this.state.optionButtons) {
            if (btn.state === 'normal' || btn.state === 'hover') {
                const isHover = x >= btn.x && x <= btn.x + btn.w &&
                               y >= btn.y && y <= btn.y + btn.h;
                btn.state = isHover ? 'hover' : 'normal';
            }
        }
    },

    // ============================================================
    // 答题逻辑
    // ============================================================
    answerQuestion(btn) {
        if (this.state.answerLock) return;
        this.state.answerLock = true;
        this.state.answerLockTime = Date.now();
        this.state.waitingForAnswer = false;
        console.log('[Game] 答题：', btn.text, btn.isAnswer ? '✓ 正确' : '✗ 错误');

        const isCorrect = btn.isAnswer;
        const player = this.state.player;
        const muzzle = player.getMuzzlePosition();

        if (isCorrect) {
            // 答对：射击正确选项
            btn.state = 'correct';
            Audio.shoot();

            // 发射子弹
            const bullet = new Bullet(muzzle.x, muzzle.y, player.weaponLevel, btn.x + btn.w / 2, btn.y + btn.h / 2);
            this.state.bullets.push(bullet);

            // 标记目标：最近的敌人或 BOSS
            this.shootAtTarget(btn);

        } else {
            // 答错：标记错误，敌人推进
            btn.state = 'wrong';
            // 标记正确答案
            for (const b of this.state.optionButtons) {
                if (b.isAnswer && b !== btn) {
                    b.state = 'correct';
                }
            }
            Audio.wrong();

            // 敌人推进
            this.advanceEnemies();

            // 连击清零
            this.state.combo = 0;
            this.state.stats.wrong++;

            // 延迟后生成下一题
            setTimeout(() => {
                if (this.state.status === 'playing') {
                    this.generateNewQuestion();
                } else if (this.state.status === 'paused') {
                    this.state.pendingNewQuestion = true;
                    console.log('[Game] 暂停中，新题排队等待恢复');
                }
            }, 1200);
        }
    },

    // 射击目标敌人
    shootAtTarget(btn) {
        // 找最低的敌人作为目标
        let target = null;
        let maxY = -Infinity;
        for (const e of this.state.enemies) {
            if (!e.isDying() && e.y > maxY) {
                maxY = e.y;
                target = e;
            }
        }
        console.log('[Game] shootAtTarget：', target ? `目标 y=${Math.round(target.y)}` : '无敌人');

        if (target) {
            // 子弹飞行 → 命中
            setTimeout(() => {
                if (this.state.status !== 'playing') {
                    // 暂停或结束：排队等恢复
                    if (this.state.status === 'paused') {
                        this.state.pendingNewQuestion = true;
                        console.log('[Game] 暂停中，新题排队等待恢复');
                    }
                    return;
                }
                const weaponCfg = Weapons.getConfig(this.state.player.weaponLevel);
                const killed = target.hit(weaponCfg.damage);
                Audio.explode();
                console.log('[Game] 命中：', killed ? '击杀' : '未击杀');

                if (killed) {
                    // 击杀：粒子爆炸
                    this.createExplosion(target.x, target.y, target.color, target.type === 'boss');

                    // 加分
                    const basePoints = target.points;
                    const comboBonus = Math.floor(basePoints * (this.state.combo * 0.1));
                    const totalPoints = basePoints + comboBonus;
                    this.addScore(totalPoints);

                    // 连击
                    this.state.combo++;
                    this.state.maxCombo = Math.max(this.state.maxCombo, this.state.combo);
                    if (this.state.combo >= 3) {
                        Audio.combo();
                    }

                    // 答对计数
                    this.state.correctCount++;
                    this.state.stats.correct++;

                    // BOSS 触发
                    if (this.state.correctCount % 10 === 0 && !this.state.bossActive) {
                        this.spawnBoss();
                    }
                } else {
                    // 未击杀：小幅加分
                    this.addScore(5);
                }

                // 生成下一题
                setTimeout(() => {
                    if (this.state.status === 'playing') {
                        this.generateNewQuestion();
                    } else if (this.state.status === 'paused') {
                        this.state.pendingNewQuestion = true;
                        console.log('[Game] 暂停中，新题排队等待恢复');
                    }
                }, 600);
            }, 200);
        } else {
            // 没有敌人：直接加分
            this.addScore(10);
            this.state.combo++;
            this.state.maxCombo = Math.max(this.state.maxCombo, this.state.combo);
            this.state.correctCount++;
            this.state.stats.correct++;

            if (this.state.correctCount % 10 === 0 && !this.state.bossActive) {
                this.spawnBoss();
            }

            setTimeout(() => {
                if (this.state.status === 'playing') {
                    this.generateNewQuestion();
                } else if (this.state.status === 'paused') {
                    this.state.pendingNewQuestion = true;
                    console.log('[Game] 暂停中，新题排队等待恢复');
                }
            }, 500);
        }
    },

    // 敌人推进（答错时）
    advanceEnemies() {
        const advanceDist = 40 + this.state.level * 5;
        for (const e of this.state.enemies) {
            if (!e.isDying()) {
                e.y += advanceDist;
            }
        }
    },

    // ============================================================
    // 分数与等级
    // ============================================================
    addScore(points) {
        const oldScore = this.state.score;
        this.state.score += points;

        // 检查升级
        const upgrade = Weapons.checkUpgrade(oldScore, this.state.score);
        if (upgrade.upgraded) {
            this.state.level = upgrade.newLevel;
            this.state.player.weaponLevel = upgrade.newLevel;
            this.state.stats.maxLevel = Math.max(this.state.stats.maxLevel, upgrade.newLevel);
            Renderer.setThemeForLevel(upgrade.newLevel);
            Audio.upgrade();
            UI.showUpgrade(upgrade.config.name, upgrade.newLevel);

            // 升级时全屏特效
            Renderer.triggerShake(5);
            this.createExplosion(Renderer.width / 2, Renderer.height / 2, upgrade.config.color, true);

            // 难度提升
            this.state.enemySpawnInterval = Math.max(90, 180 - upgrade.newLevel * 15);
        }

        // 更新 HUD
        const weaponCfg = Weapons.getConfig(this.state.player.weaponLevel);
        const enemyProgress = this.getEnemyProgress();
        UI.updateHUD(this.state.score, this.state.level, this.state.combo,
                     weaponCfg.name, enemyProgress);
    },

    // 获取敌人进度（最接近底部的敌人位置，0-1）
    getEnemyProgress() {
        let maxProgress = 0;
        for (const e of this.state.enemies) {
            if (!e.isDying()) {
                const progress = e.y / (Renderer.height - 60);
                if (progress > maxProgress) maxProgress = progress;
            }
        }
        return maxProgress;
    },

    // ============================================================
    // 敌人生成
    // ============================================================
    spawnEnemy() {
        if (this.state.bossActive) return; // BOSS 存在时不生成小怪
        const enemy = EnemyFactory.create(this.state.level);
        this.state.enemies.push(enemy);
    },

    spawnBoss() {
        this.state.bossActive = true;
        const boss = EnemyFactory.createBoss(this.state.level);
        this.state.enemies.push(boss);
        Renderer.triggerShake(8);
    },

    // ============================================================
    // 粒子爆炸
    // ============================================================
    createExplosion(x, y, color, isBig = false) {
        const count = isBig ? 30 : 15;
        for (let i = 0; i < count; i++) {
            const angle = (i / count) * Math.PI * 2;
            const speed = 3 + Math.random() * 5;
            const particle = new Particle(x, y, color, {
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed,
                size: 3 + Math.random() * 5,
                life: 30 + Math.random() * 20,
                gravity: 0.15,
                shape: Math.random() < 0.3 ? 'star' : 'circle'
            });
            this.state.particles.push(particle);
        }
        // 黄色亮光粒子
        for (let i = 0; i < count / 2; i++) {
            const angle = Math.random() * Math.PI * 2;
            const speed = 2 + Math.random() * 4;
            this.state.particles.push(new Particle(x, y, '#FFEB3B', {
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed,
                size: 2 + Math.random() * 3,
                life: 20 + Math.random() * 15,
                gravity: 0.1
            }));
        }
    },

    // ============================================================
    // 游戏循环更新
    // ============================================================
    update() {
        if (this.state.status !== 'playing') return;

        // 自愈：answerLock 卡住超过 5 秒，强制解锁重新出题
        if (this.state.answerLock) {
            if (!this.state.answerLockTime) {
                this.state.answerLockTime = Date.now();
            } else if (Date.now() - this.state.answerLockTime > 5000) {
                console.warn('[Game] answerLock 卡住超过 5 秒，强制解锁重新出题');
                this.state.answerLock = false;
                this.state.answerLockTime = 0;
                this.generateNewQuestion();
            }
        } else {
            this.state.answerLockTime = 0;
        }

        // 玩家更新
        if (this.state.player) {
            this.state.player.update();
        }

        // 敌人生成
        this.state.enemySpawnTimer++;
        if (this.state.enemySpawnTimer >= this.state.enemySpawnInterval) {
            this.state.enemySpawnTimer = 0;
            this.spawnEnemy();
        }

        // 敌人更新
        for (let i = this.state.enemies.length - 1; i >= 0; i--) {
            const e = this.state.enemies[i];
            e.update();

            // 移除死亡的敌人
            if (e.isDead()) {
                if (e.type === 'boss') {
                    this.state.bossActive = false;
                }
                this.state.enemies.splice(i, 1);
                continue;
            }

            // 敌人到达底部 → 游戏结束
            if (e.y > Renderer.height - 60 && !e.isDying()) {
                this.gameOver();
                return;
            }
        }

        // 子弹更新
        for (let i = this.state.bullets.length - 1; i >= 0; i--) {
            const b = this.state.bullets[i];
            const trailParticle = b.update();
            if (trailParticle) {
                this.state.particles.push(trailParticle);
            }
            if (b.isDead()) {
                this.state.bullets.splice(i, 1);
            }
        }

        // 粒子更新
        for (let i = this.state.particles.length - 1; i >= 0; i--) {
            const p = this.state.particles[i];
            p.update();
            if (p.isDead()) {
                this.state.particles.splice(i, 1);
            }
        }

        // 限制粒子数量
        if (this.state.particles.length > 200) {
            this.state.particles.splice(0, this.state.particles.length - 200);
        }

        // 更新 HUD
        const weaponCfg = Weapons.getConfig(this.state.player.weaponLevel);
        UI.updateHUD(this.state.score, this.state.level, this.state.combo,
                     weaponCfg.name, this.getEnemyProgress());
    },

    // ============================================================
    // 游戏结束
    // ============================================================
    gameOver() {
        this.state.status = 'gameover';
        Audio.stopBGM();
        Audio.gameover();

        const isNewRecord = Storage.setHighScore(this.state.score);
        this.state.stats.maxLevel = Math.max(this.state.stats.maxLevel, this.state.level);
        this.state.stats.maxCombo = this.state.maxCombo;

        UI.hideHUD();
        UI.showGameOver(this.state.score, this.state.stats);
    },

    // ============================================================
    // 暂停/继续
    // ============================================================
    pause() {
        if (this.state.status === 'playing') {
            this.state.status = 'paused';
            UI.showPause();
            Audio.stopBGM();
        }
    },

    resume() {
        if (this.state.status === 'paused') {
            this.state.status = 'playing';
            UI.hidePause();
            Audio.startBGM();
            // 恢复时补生成排队的新题
            if (this.state.pendingNewQuestion) {
                this.state.pendingNewQuestion = false;
                console.log('[Game] 恢复游戏，补生成新题');
                this.generateNewQuestion();
            }
        }
    },

    backToMenu() {
        this.state.status = 'menu';
        Audio.stopBGM();
        UI.hideAll();
        UI.showMenu();
    }
};
