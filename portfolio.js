'use strict';

const theme = document.querySelector('#theme-toggle');
function syncTheme() {
    const next = document.body.dataset.theme === 'light' ? 'dark' : 'light';
    theme.setAttribute('aria-label', 'Switch to ' + next + ' mode');
    theme.title = theme.getAttribute('aria-label');
}
theme.hidden = false;
theme.onclick = () => {
    const light = document.body.dataset.theme !== 'light';
    document.body.dataset.theme = light ? 'light' : 'dark';
    syncTheme();
    try { localStorage.setItem('theme', light ? 'light' : 'dark'); } catch {}
};
syncTheme();

const toggle = document.querySelector('#nav-toggle');
const actions = document.querySelector('#nav-actions');
function menu(open) {
    actions.classList.toggle('nav-open', open);
    toggle.classList.toggle('is-active', open);
    toggle.setAttribute('aria-expanded', String(open));
}
toggle.hidden = false;
toggle.onclick = () => menu(!actions.classList.contains('nav-open'));
document.addEventListener('click', event => {
    if (!toggle.contains(event.target)) menu(false);
});
document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && actions.classList.contains('nav-open')) {
        menu(false);
        toggle.focus();
    }
});
const links = [...document.querySelectorAll('.nav-links a[href^="#"]')];
if (links.length) {
    const tabs = document.querySelector('.nav-links');
    const sections = links.map(link => document.querySelector(link.hash));
    let active = -1;
    let navigating = false;
    let settle;

    function positionLine() {
        const link = links[active];
        if (!link || !link.offsetWidth) return;
        tabs.style.setProperty('--tab-x', link.offsetLeft + 'px');
        tabs.style.setProperty('--tab-scale', link.offsetWidth / 100);
    }

    function selectTab(current) {
        if (active === current) return;
        active = current;
        links.forEach((link, i) => {
            if (i === current) link.setAttribute('aria-current', 'location');
            else link.removeAttribute('aria-current');
        });
        positionLine();
    }

    function highlight() {
        const atBottom = scrollY + innerHeight >= document.documentElement.scrollHeight - 2;
        const current = sections.findLastIndex(section => section.getBoundingClientRect().top <= 100);
        selectTab(atBottom ? links.length - 1 : Math.max(0, current));
    }

    // Skip intermediate sections while the browser scrolls to a clicked anchor.
    function resumeTracking() {
        clearTimeout(settle);
        settle = setTimeout(() => {
            navigating = false;
            highlight();
        }, 150);
    }
    links.forEach((link, i) => link.addEventListener('click', event => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        navigating = true;
        selectTab(i);
        resumeTracking();
    }));
    highlight();
    addEventListener('scroll', () => navigating ? resumeTracking() : highlight(), {passive: true});
    addEventListener('resize', highlight);
    const observer = new ResizeObserver(positionLine);
    links.forEach(link => observer.observe(link.parentElement));
}

const terminal = document.querySelector('#terminal-output');
if (terminal && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    // The complete text reserves its final height and stays available to screen readers.
    const text = terminal.textContent;
    const typing = document.createElement('span');
    typing.setAttribute('aria-hidden', 'true');
    terminal.classList.add('typing');
    terminal.append(typing);
    let count = 0;
    function type() {
        typing.textContent = text.slice(0, ++count);
        if (count < text.length) setTimeout(type, text[count - 1] === '\n' ? 170 : 17);
        else {
            typing.remove();
            terminal.classList.remove('typing');
        }
    }
    type();
}

const toolbar = document.querySelector('.toolbar');
if (toolbar) {
    const about = document.querySelector('#about-text');
    const source = document.querySelector('#source');
    function update(text) {
        about.textContent = text;
        source.textContent = '# About Me\n\n' + text;
    }
    update(about.textContent);
    fetch('about.txt').then(response => response.ok ? response.text() : null)
        .then(text => { if (text?.trim()) update(text.trim()); })
        .catch(() => {}); // Keep the embedded copy offline.
    toolbar.hidden = false;
    for (const button of toolbar.children) {
        button.onclick = () => {
            for (const other of toolbar.children) {
                other.setAttribute('aria-pressed', String(other === button));
                document.getElementById(other.getAttribute('aria-controls')).hidden = other !== button;
            }
        };
    }
}

const archive = document.querySelector('.archive');
if (archive) {
    const filter = archive.querySelector('select');
    function showMatches() {
        for (const entry of archive.querySelectorAll('article')) {
            entry.hidden = filter.value !== 'all' && !entry.dataset.category.split(' ').includes(filter.value);
        }
    }
    filter.onchange = showMatches;
    showMatches();
    archive.querySelector('aside').hidden = false;
}

const explorer = document.querySelector('.explorer');
if (explorer) {
    const sidebar = explorer.querySelector('aside');
    const [filter, picker] = sidebar.querySelectorAll('select');
    const list = sidebar.querySelector('.files');
    const entries = [...explorer.querySelectorAll('article')];
    const buttons = entries.map((entry, index) => {
        const button = document.createElement('button');
        button.textContent = entry.querySelector('h2,h3').textContent;
        button.onclick = () => select(index);
        list.append(button);
        return button;
    });
    function select(index) {
        entries.forEach((entry, i) => {
            entry.hidden = i !== index;
            buttons[i].setAttribute('aria-pressed', String(i === index));
        });
        picker.value = String(index);
    }
    function filterEntries() {
        const previous = Number(picker.value);
        picker.replaceChildren();
        entries.forEach((entry, i) => {
            const show = filter.value === 'all' || entry.dataset.category.split(' ').includes(filter.value);
            buttons[i].hidden = !show;
            if (show) picker.add(new Option(buttons[i].textContent, String(i)));
        });
        select(buttons[previous].hidden ? Number(picker.value) : previous);
    }
    list.onkeydown = event => {
        const available = buttons.filter(button => !button.hidden);
        const current = available.indexOf(event.target);
        const target = {ArrowDown: current + 1, ArrowUp: current - 1, Home: 0, End: available.length - 1}[event.key];
        if (typeof target !== 'number') return;
        event.preventDefault();
        const next = available[(target + available.length) % available.length];
        next.focus();
        next.click();
    };
    filter.onchange = filterEntries;
    picker.onchange = () => select(Number(picker.value));
    filterEntries();
    sidebar.hidden = false;
}
