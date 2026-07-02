// ============================================================
// storage.js - localStorage 存档（最高分/设置）
// ============================================================
const Storage = {
    KEY_HIGH_SCORE: 'hanzi_shooter_high_score',
    KEY_SETTINGS: 'hanzi_shooter_settings',

    getHighScore() {
        return parseInt(localStorage.getItem(this.KEY_HIGH_SCORE) || '0', 10);
    },

    setHighScore(score) {
        const current = this.getHighScore();
        if (score > current) {
            localStorage.setItem(this.KEY_HIGH_SCORE, String(score));
            return true;
        }
        return false;
    },

    getSettings() {
        try {
            return JSON.parse(localStorage.getItem(this.KEY_SETTINGS) || '{}');
        } catch (e) {
            return {};
        }
    },

    saveSettings(settings) {
        localStorage.setItem(this.KEY_SETTINGS, JSON.stringify(settings));
    },

    getSetting(key, defaultVal) {
        const settings = this.getSettings();
        return settings[key] !== undefined ? settings[key] : defaultVal;
    },

    setSetting(key, value) {
        const settings = this.getSettings();
        settings[key] = value;
        this.saveSettings(settings);
    }
};
