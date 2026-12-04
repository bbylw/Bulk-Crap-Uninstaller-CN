// 实时时间
const timeEl = document.getElementById('liveTime');
function updateTime() {
    const d = new Date();
    const pad = n => String(n).padStart(2, '0');
    timeEl.textContent = `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}
updateTime();
setInterval(updateTime, 1000);

// 自动获取 GitHub 最新版本号
(async function syncVersion() {
    const targets = document.querySelectorAll('[data-version]');
    if (!targets.length) return;
    try {
        const res = await fetch('https://api.github.com/repos/Klocman/Bulk-Crap-Uninstaller/releases/latest', {
            headers: { 'Accept': 'application/vnd.github+json' }
        });
        if (!res.ok) throw new Error('GitHub API ' + res.status);
        const data = await res.json();
        const tag = (data.tag_name || '').replace(/^v/i, ''); // 6.3
        if (!tag) return;
        const versionTag = 'v' + tag; // v6.3
        targets.forEach(el => {
            el.textContent = el.textContent.replace(/v\d+(\.\d+)*/i, versionTag);
        });
    } catch (e) {
        console.warn('[BCU] 版本同步失败，使用内置版本：', e.message);
    }
})();

// 自定义光标
const cursor = document.getElementById('cursor');
let mx = 0, my = 0, cx = 0, cy = 0;
document.addEventListener('mousemove', e => {
    mx = e.clientX; my = e.clientY;
});
function animateCursor() {
    cx += (mx - cx) * 0.18;
    cy += (my - cy) * 0.18;
    cursor.style.left = cx + 'px';
    cursor.style.top = cy + 'px';
    requestAnimationFrame(animateCursor);
}
animateCursor();

document.querySelectorAll('a, button, .feature, .download-item, .sources-list a').forEach(el => {
    el.addEventListener('mouseenter', () => cursor.classList.add('hover'));
    el.addEventListener('mouseleave', () => cursor.classList.remove('hover'));
});

// 滚动揭示
const revealObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            entry.target.classList.add('in');
            revealObserver.unobserve(entry.target);
        }
    });
}, { threshold: 0.12, rootMargin: '0px 0px -60px 0px' });

document.querySelectorAll('.reveal').forEach(el => revealObserver.observe(el));

// 导航高亮
const sections = document.querySelectorAll('section[id]');
const navLinks = document.querySelectorAll('.nav-menu a');
const navObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            const id = entry.target.id;
            navLinks.forEach(link => {
                link.style.background = '';
                link.style.color = '';
                if (link.getAttribute('href') === '#' + id) {
                    link.style.background = 'var(--ink)';
                    link.style.color = 'var(--paper)';
                }
            });
        }
    });
}, { rootMargin: '-40% 0px -50% 0px' });
sections.forEach(s => navObserver.observe(s));
