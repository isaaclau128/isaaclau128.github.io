'use strict';

(() => {
    const book = document.querySelector('.workbook');
    const table = book.querySelector('table');
    const term = book.querySelector('#term');
    const query = book.querySelector('#query');
    const department = book.querySelector('#department');
    const order = book.querySelector('#order');
    const sheets = book.querySelector('.sheets');
    const [previous, next] = book.querySelectorAll('.sheet-nav button');
    const names = [];
    const records = [];

    // The static table doubles as a complete, script-free transcript.
    for (const group of [...table.tBodies]) {
        const semester = group.rows[0].textContent.trim();
        names.push(semester);
        for (const row of [...group.rows].slice(1)) {
            const code = row.cells[1].textContent;
            const title = row.cells[2].firstChild.nodeValue;
            records.push({
                semester, row, code, title,
                department: code.match(/^[A-Z]{4}/)[0],
                credits: Number(row.cells[3].textContent)
            });
        }
    }
    for (const prefix of [...new Set(records.map(item => item.department))].sort()) {
        department.add(new Option(prefix, prefix));
    }

    function render() {
        const search = query.value.trim().toLowerCase();
        const matches = records.filter(item =>
            item.semester === term.value &&
            (!department.value || department.value === item.department) &&
            (item.code + ' ' + item.title).toLowerCase().includes(search)
        );
        const key = order.value;
        if (key === 'credits') matches.sort((a, b) => b.credits - a.credits);
        if (key === 'code' || key === 'title') matches.sort((a, b) => a[key].localeCompare(b[key]));

        const body = table.tBodies[0];
        body.replaceChildren();
        let sum = 0;
        matches.forEach((item, index) => {
            item.row.cells[0].textContent = index + 1;
            body.append(item.row);
            sum += item.credits;
        });
        book.querySelector('#sheet-name').textContent = term.value;
        book.querySelector('.empty').hidden = matches.length !== 0;
        table.tFoot.querySelector('td').textContent = sum;
        book.querySelector('output').textContent =
            matches.length + (matches.length === 1 ? ' course' : ' courses') +
            ', ' + sum + (sum === 1 ? ' credit' : ' credits');
    }

    function positionLine() {
        const tab = sheets.children[term.selectedIndex];
        sheets.style.setProperty('--sheet-x', tab.offsetLeft + 'px');
        sheets.style.setProperty('--sheet-scale', tab.offsetWidth / 100);
        const left = tab.offsetLeft - (sheets.clientWidth - tab.offsetWidth) / 2;
        sheets.scrollLeft = Math.max(0, left);
    }

    function switchSheet(index, focus = false) {
        term.selectedIndex = index;
        previous.disabled = index === 0;
        next.disabled = index === names.length - 1;
        [...sheets.children].forEach((tab, i) => {
            tab.setAttribute('aria-pressed', String(i === index));
            tab.tabIndex = i === index ? 0 : -1;
        });
        render();
        positionLine();
        if (focus) sheets.children[index].focus({preventScroll: true});
    }

    names.forEach((name, i) => {
        term.add(new Option(name.split(' (')[0], name));
        const tab = document.createElement('button');
        tab.type = 'button';
        tab.textContent = name.split('-')[0];
        tab.title = name;
        tab.onclick = () => switchSheet(i);
        sheets.append(tab);
    });
    sheets.onkeydown = event => {
        const index = term.selectedIndex;
        const target = {ArrowLeft: index - 1, ArrowRight: index + 1, Home: 0, End: names.length - 1}[event.key];
        if (typeof target !== 'number') return;
        event.preventDefault();
        switchSheet(Math.max(0, Math.min(names.length - 1, target)), true);
    };
    previous.onclick = () => switchSheet(term.selectedIndex - 1);
    next.onclick = () => switchSheet(term.selectedIndex + 1);
    term.onchange = () => switchSheet(term.selectedIndex);
    query.oninput = department.onchange = order.onchange = render;
    book.querySelector('.sheet-status button').onclick = () => {
        query.value = department.value = '';
        order.value = 'original';
        render();
    };

    for (const group of [...table.tBodies].slice(1)) group.remove();
    for (const el of book.querySelectorAll('.tools, #sheet-name, tfoot, .sheet-nav, .sheet-status')) el.hidden = false;
    switchSheet(0);
    const observer = new ResizeObserver(positionLine);
    observer.observe(sheets);
    for (const tab of sheets.children) observer.observe(tab);
})();
