// ============================================================
// main.js - 入口：初始化、事件绑定、游戏循环
// ============================================================
(function() {
    'use strict';

    let animationId = null;
    let lastFrameTime = 0;
    const TARGET_FPS = 60;
    const FRAME_INTERVAL = 1000 / TARGET_FPS;

    // ============================================================
    // 初始化
    // ============================================================
    async function init() {
        console.log('[Main] 初始化游戏...');

        // 初始化渲染器
        Renderer.init();

        // 初始化 UI
        UI.init();

        // 加载字库数据
        try {
            await Quiz.load();
            console.log('[Main] 字库加载完成');
        } catch (e) {
            console.error('[Main] 字库加载失败，游戏无法开始', e);
            showError('字库数据加载失败，请确保通过 HTTP 服务器访问（不要直接打开 HTML 文件）');
            return;
        }

        // 绑定事件
        bindEvents();

        // 显示主菜单
        UI.showMenu();

        // 启动游戏循环
        startGameLoop();

        console.log('[Main] 游戏初始化完成');
    }

    // ============================================================
    // 事件绑定
    // ============================================================
    function bindEvents() {
        // 开始游戏按钮
        document.getElementById('start-btn').addEventListener('click', () => {
            if (!UI.selectedGrade) {
                alert('请先选择年级！');
                return;
            }
            Game.startGame(UI.selectedGrade, UI.selectedMode);
        });

        // 重新开始
        document.getElementById('restart-btn').addEventListener('click', () => {
            Game.startGame(UI.selectedGrade, UI.selectedMode);
        });

        // 返回菜单
        document.getElementById('menu-btn').addEventListener('click', () => {
            Game.backToMenu();
        });

        // 暂停/继续
        document.getElementById('resume-btn').addEventListener('click', () => {
            Game.resume();
        });

        document.getElementById('quit-btn').addEventListener('click', () => {
            Game.backToMenu();
        });

        // Canvas 点击事件
        const canvas = document.getElementById('game-canvas');
        canvas.addEventListener('click', (e) => {
            const rect = canvas.getBoundingClientRect();
            const scaleX = canvas.width / rect.width;
            const scaleY = canvas.height / rect.height;
            const x = (e.clientX - rect.left) * scaleX;
            const y = (e.clientY - rect.top) * scaleY;
            Game.handleClick(x, y);
        });

        // Canvas 鼠标移动（hover 效果）
        canvas.addEventListener('mousemove', (e) => {
            const rect = canvas.getBoundingClientRect();
            const scaleX = canvas.width / rect.width;
            const scaleY = canvas.height / rect.height;
            const x = (e.clientX - rect.left) * scaleX;
            const y = (e.clientY - rect.top) * scaleY;
            Game.handleMouseMove(x, y);
        });

        // 触摸事件（移动端）
        canvas.addEventListener('touchstart', (e) => {
            e.preventDefault();
            if (e.touches.length > 0) {
                const touch = e.touches[0];
                const rect = canvas.getBoundingClientRect();
                const scaleX = canvas.width / rect.width;
                const scaleY = canvas.height / rect.height;
                const x = (touch.clientX - rect.left) * scaleX;
                const y = (touch.clientY - rect.top) * scaleY;
                Game.handleClick(x, y);
            }
        }, { passive: false });

        // 键盘事件（暂停）
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' || e.key === 'p' || e.key === 'P') {
                if (Game.state.status === 'playing') {
                    Game.pause();
                } else if (Game.state.status === 'paused') {
                    Game.resume();
                }
            }
        });

        // 页面隐藏时自动暂停（切标签页/最小化），点击 Canvas 不触发
        document.addEventListener('visibilitychange', () => {
            if (document.hidden && Game.state.status === 'playing') {
                Game.pause();
            }
        });
    }

    // ============================================================
    // 游戏循环
    // ============================================================
    function startGameLoop() {
        function loop(timestamp) {
            animationId = requestAnimationFrame(loop);

            // 帧率控制
            const elapsed = timestamp - lastFrameTime;
            if (elapsed < FRAME_INTERVAL) return;
            lastFrameTime = timestamp - (elapsed % FRAME_INTERVAL);

            // 更新（异常不中断循环）
            try {
                Game.update();
            } catch (e) {
                console.error('[Loop] Game.update 出错', e);
            }

            // 渲染（异常不中断循环）
            try {
                Renderer.render(Game.state);
            } catch (e) {
                console.error('[Loop] Renderer.render 出错', e);
                // 渲染崩溃时尝试清屏，避免画面残留
                try {
                    Renderer.ctx.clearRect(0, 0, Renderer.width, Renderer.height);
                } catch (_) {}
            }
        }
        animationId = requestAnimationFrame(loop);
    }

    // ============================================================
    // 错误提示
    // ============================================================
    function showError(msg) {
        const container = document.getElementById('game-container');
        container.innerHTML = `
            <div style="display:flex;align-items:center;justify-content:center;height:100%;padding:40px;text-align:center;">
                <div>
                    <h2 style="color:#E53935;font-size:28px;margin-bottom:16px;">加载失败</h2>
                    <p style="color:#546E7A;font-size:16px;line-height:1.8;">${msg}</p>
                    <p style="color:#78909C;font-size:14px;margin-top:20px;">
                        提示：在项目目录运行<br>
                        <code style="background:#f5f5f5;padding:8px 12px;border-radius:6px;margin-top:8px;display:inline-block;">
                            python -m http.server 8080
                        </code><br>
                        然后访问 http://localhost:8080
                    </p>
                </div>
            </div>
        `;
    }

    // ============================================================
    // 启动
    // ============================================================
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
