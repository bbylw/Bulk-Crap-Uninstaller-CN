// 渐进增强标记：CSS 中依赖 JS 的动画样式均以 .js 为前提
document.documentElement.classList.add('js');

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

// 实时时间（使用 Intl 而非手工补零）
const timeEl = $('#liveTime');
if (timeEl) {
    const timeFormat = new Intl.DateTimeFormat('zh-CN', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hourCycle: 'h23'
    });
    const updateTime = () => { timeEl.textContent = timeFormat.format(new Date()); };
    updateTime();
    setInterval(updateTime, 1000);
}

// 自动获取 GitHub 最新版本号：缓存 6 小时，失败时保留内置版本
(async function syncVersion() {
    const targets = $$('[data-version]');
    if (!targets.length) return;

    const storageKey = 'bcu.latestVersion';
    const applyVersion = version => {
        const label = `v${version}`;
        targets.forEach(el => {
            el.textContent = el.textContent.replace(/v\d+(?:\.\d+)*/i, label);
        });
    };

    try {
        const cached = JSON.parse(localStorage.getItem(storageKey) || 'null');
        if (cached && Date.now() - cached.savedAt < 6 * 60 * 60 * 1000) {
            applyVersion(cached.version);
            return;
        }
    } catch {
        // localStorage 不可用时忽略缓存
    }

    try {
        const res = await fetch('https://api.github.com/repos/Klocman/Bulk-Crap-Uninstaller/releases/latest', {
            headers: { Accept: 'application/vnd.github+json' },
            signal: AbortSignal.timeout ? AbortSignal.timeout(8000) : undefined
        });
        if (!res.ok) throw new Error(`GitHub API ${res.status}`);
        const { tag_name: tagName = '' } = await res.json();
        const version = tagName.replace(/^v/i, '');
        if (!version) return;
        applyVersion(version);
        try {
            localStorage.setItem(storageKey, JSON.stringify({ version, savedAt: Date.now() }));
        } catch {
            // 忽略存储失败
        }
    } catch (error) {
        console.warn('[BCU] 版本同步失败，使用内置版本：', error.message);
    }
})();

// 自定义光标：仅在精细指针设备、且未开启减少动态效果时启用
const cursor = $('#cursor');
if (cursor && window.matchMedia('(pointer: fine)').matches && !reduceMotion.matches) {
    let targetX = -100;
    let targetY = -100;
    let currentX = -100;
    let currentY = -100;
    let frame = 0;

    const render = () => {
        currentX += (targetX - currentX) * 0.18;
        currentY += (targetY - currentY) * 0.18;
        cursor.style.translate = `${currentX}px ${currentY}px`;
        if (Math.abs(targetX - currentX) > 0.1 || Math.abs(targetY - currentY) > 0.1) {
            frame = requestAnimationFrame(render);
        } else {
            frame = 0;
        }
    };

    document.addEventListener('pointermove', event => {
        if (event.pointerType === 'touch') return;
        targetX = event.clientX;
        targetY = event.clientY;
        if (!frame) frame = requestAnimationFrame(render);
    }, { passive: true });

    $$('a, button, .feature, .download-item, .sources-list a').forEach(el => {
        el.addEventListener('pointerenter', () => cursor.classList.add('hover'));
        el.addEventListener('pointerleave', () => cursor.classList.remove('hover'));
    });
}

// 滚动揭示（尊重减少动态效果 / 无 IntersectionObserver 时直接展示）
const revealElements = $$('.reveal');
if (reduceMotion.matches || !('IntersectionObserver' in window)) {
    revealElements.forEach(el => el.classList.add('in'));
} else {
    const revealObserver = new IntersectionObserver((entries, observer) => {
        for (const entry of entries) {
            if (!entry.isIntersecting) continue;
            entry.target.classList.add('in');
            observer.unobserve(entry.target);
        }
    }, { threshold: 0.12, rootMargin: '0px 0px -60px 0px' });
    revealElements.forEach(el => revealObserver.observe(el));
}

// 滚动字幕暂停 / 播放
const marquee = $('#marquee');
const marqueeToggle = $('.marquee-toggle');
if (marquee && marqueeToggle) {
    const setPaused = paused => {
        marquee.toggleAttribute('data-paused', paused);
        marqueeToggle.textContent = paused ? '播放' : '暂停';
        marqueeToggle.setAttribute('aria-label', paused ? '播放滚动字幕' : '暂停滚动字幕');
    };
    marqueeToggle.addEventListener('click', () => {
        setPaused(!marquee.hasAttribute('data-paused'));
    });
}

// 窄屏导航：使用原生 Popover，宽屏保持内联导航
const navMenu = $('#site-menu');
const menuButton = $('.menu-button');
const narrowNav = window.matchMedia('(max-width: 720px)');
const supportsPopover = 'popover' in HTMLElement.prototype;

if (navMenu && menuButton) {
    if (supportsPopover) {
        const syncNavMode = () => {
            if (narrowNav.matches) {
                navMenu.setAttribute('popover', 'auto');
            } else {
                if (navMenu.matches(':popover-open')) navMenu.hidePopover();
                navMenu.removeAttribute('popover');
            }
        };
        syncNavMode();
        narrowNav.addEventListener('change', syncNavMode);

        navMenu.addEventListener('toggle', event => {
            menuButton.setAttribute('aria-expanded', String(event.newState === 'open'));
        });

        navMenu.addEventListener('click', event => {
            if (event.target.closest('a') && navMenu.matches(':popover-open')) {
                navMenu.hidePopover();
            }
        });
    } else {
        menuButton.hidden = true;
    }
}

// 导航高亮：根据当前进入视口中心的区块更新链接状态
const navLinks = $$('.nav-menu a');
const currentSections = $$('main section[id]');

const setCurrentLink = id => {
    navLinks.forEach(link => {
        const isCurrent = link.getAttribute('href') === `#${id}`;
        link.classList.toggle('target-current', isCurrent);
        if (isCurrent) {
            link.setAttribute('aria-current', 'true');
        } else {
            link.removeAttribute('aria-current');
        }
    });
};

if ('IntersectionObserver' in window) {
    const navObserver = new IntersectionObserver(entries => {
        for (const entry of entries) {
            if (entry.isIntersecting) setCurrentLink(entry.target.id);
        }
    }, { rootMargin: '-40% 0px -50% 0px' });
    currentSections.forEach(section => navObserver.observe(section));
}
