// ============================================================
// ui.js - UI 控制（菜单/HUD/结算/升级提示）
// ============================================================
const UI = {
    // 层引用
    menuLayer: null,
    hudLayer: null,
    upgradeLayer: null,
    gameoverLayer: null,
    pauseLayer: null,

    // 当前选择
    selectedGrade: null,
    selectedMode: 'mixed',

    init() {
        this.menuLayer = document.getElementById('menu-layer');
        this.hudLayer = document.getElementById('hud-layer');
        this.upgradeLayer = document.getElementById('upgrade-layer');
        this.gameoverLayer = document.getElementById('gameover-layer');
        this.pauseLayer = document.getElementById('pause-layer');

        // 恢复上次设置
        this.selectedGrade = Storage.getSetting('grade', null);
        this.selectedMode = Storage.getSetting('mode', 'mixed');

        this.bindGradeButtons();
        this.bindModeButtons();
        this.updateHighScore();
        this.restoreSelections();
    },

    restoreSelections() {
        if (this.selectedGrade) {
            const btn = document.querySelector(`.grade-btn[data-grade="${this.selectedGrade}"]`);
            if (btn) btn.classList.add('selected');
        }
        if (this.selectedMode) {
            const btn = document.querySelector(`.mode-btn[data-mode="${this.selectedMode}"]`);
            if (btn) {
                document.querySelectorAll('.mode-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
            }
        }
    },

    bindGradeButtons() {
        document.querySelectorAll('.grade-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                document.querySelectorAll('.grade-btn').forEach(b => b.classList.remove('selected'));
                btn.classList.add('selected');
                this.selectedGrade = btn.dataset.grade;
                Storage.setSetting('grade', this.selectedGrade);
            });
        });
    },

    bindModeButtons() {
        document.querySelectorAll('.mode-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                document.querySelectorAll('.mode-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                this.selectedMode = btn.dataset.mode;
                Storage.setSetting('mode', this.selectedMode);
            });
        });
    },

    updateHighScore() {
        document.getElementById('high-score').textContent = Storage.getHighScore();
    },

    // 显示/隐藏层
    showMenu() {
        this.hideAll();
        this.menuLayer.classList.add('active');
        this.updateHighScore();
    },

    showHUD() {
        this.hudLayer.classList.add('active');
    },

    hideHUD() {
        this.hudLayer.classList.remove('active');
    },

    showGameOver(score, stats) {
        this.hideAll();
        this.gameoverLayer.classList.add('active');
        document.getElementById('final-score').textContent = score;
        document.getElementById('stat-correct').textContent = stats.correct;
        document.getElementById('stat-wrong').textContent = stats.wrong;
        document.getElementById('stat-level').textContent = stats.maxLevel;
        document.getElementById('stat-combo').textContent = stats.maxCombo;
        this.updateHighScore();
    },

    showPause() {
        this.pauseLayer.classList.add('active');
    },

    hidePause() {
        this.pauseLayer.classList.remove('active');
    },

    showUpgrade(weaponName, level) {
        document.getElementById('upgrade-weapon-name').textContent = weaponName;
        document.getElementById('upgrade-level').textContent = level;
        this.upgradeLayer.classList.add('active');
        setTimeout(() => {
            this.upgradeLayer.classList.remove('active');
        }, 1500);
    },

    hideAll() {
        this.menuLayer.classList.remove('active');
        this.hudLayer.classList.remove('active');
        this.upgradeLayer.classList.remove('active');
        this.gameoverLayer.classList.remove('active');
        this.pauseLayer.classList.remove('active');
    },

    // 更新 HUD
    updateHUD(score, level, combo, weaponName, enemyProgress) {
        document.getElementById('score').textContent = score;
        document.getElementById('level').textContent = level;
        document.getElementById('combo').textContent = combo;
        document.getElementById('weapon-name').textContent = weaponName;
        document.getElementById('enemy-progress').style.width = Math.min(100, enemyProgress * 100) + '%';

        // 连击高亮
        const comboBox = document.getElementById('combo-box');
        if (combo >= 3) {
            comboBox.classList.add('active');
            setTimeout(() => comboBox.classList.remove('active'), 400);
        }
    }
};
