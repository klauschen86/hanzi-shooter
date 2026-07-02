// ============================================================
// weapons.js - 武器系统（5 级升级树）
// ============================================================
const Weapons = {
    // 武器配置
    CONFIGS: [
        { level: 1, name: '普通子弹', threshold: 0, color: '#FFD54F', damage: 1 },
        { level: 2, name: '双发子弹', threshold: 100, color: '#FF8A65', damage: 1 },
        { level: 3, name: '激光束', threshold: 300, color: '#EF5350', damage: 1 },
        { level: 4, name: '等离子球', threshold: 600, color: '#AB47BC', damage: 2 },
        { level: 5, name: '彩虹光柱', threshold: 1000, color: 'rainbow', damage: 3 }
    ],

    // 根据分数获取武器等级
    getLevelByScore(score) {
        let level = 1;
        for (const cfg of this.CONFIGS) {
            if (score >= cfg.threshold) level = cfg.level;
        }
        return level;
    },

    // 获取武器配置
    getConfig(level) {
        return this.CONFIGS[level - 1] || this.CONFIGS[0];
    },

    // 检查是否升级
    checkUpgrade(oldScore, newScore) {
        const oldLevel = this.getLevelByScore(oldScore);
        const newLevel = this.getLevelByScore(newScore);
        if (newLevel > oldLevel) {
            return { upgraded: true, newLevel: newLevel, config: this.getConfig(newLevel) };
        }
        return { upgraded: false };
    },

    // 获取下一个升级阈值
    getNextThreshold(score) {
        for (const cfg of this.CONFIGS) {
            if (score < cfg.threshold) return cfg.threshold;
        }
        return null; // 已满级
    }
};
