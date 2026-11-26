(() => {
    // Menú móvil
    const toggle = document.querySelector('.nav__toggle');
    const links = document.querySelector('.nav__links');
    toggle.addEventListener('click', () => {
        const open = links.classList.toggle('open');
        toggle.setAttribute('aria-expanded', open);
    });
    links.addEventListener('click', e => {
        if (e.target.tagName === 'A') links.classList.remove('open');
    });

    // Animaciones al hacer scroll
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const revealEls = document.querySelectorAll('.section h2, .stat, .card, .compare__col, .tech, .price, .legal__item, .be, .table, .callout');
    revealEls.forEach(el => el.classList.add('reveal'));

    const countUp = el => {
        const target = parseFloat(el.dataset.count);
        const dec = +el.dataset.decimals || 0;
        const suf = el.dataset.suffix || '';
        if (reduce) return;
        const t0 = performance.now(), dur = 1300;
        const step = now => {
            const k = Math.min(1, (now - t0) / dur);
            const v = target * (1 - Math.pow(1 - k, 3));
            el.textContent = v.toFixed(dec) + suf;
            if (k < 1) requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
    };

    const io = new IntersectionObserver(entries => {
        entries.forEach(en => {
            if (!en.isIntersecting) return;
            en.target.classList.add('in');
            en.target.querySelectorAll('[data-count]').forEach(countUp);
            en.target.querySelectorAll('.bar').forEach(b => b.classList.add('in'));
            io.unobserve(en.target);
        });
    }, { threshold: 0.15 });
    revealEls.forEach(el => io.observe(el));

    // Punto de equilibrio
    const $ = id => document.getElementById(id);
    const cf = $('cf'), p = $('p'), cv = $('cv');
    const DEF = { cf: 32000, p: 2500, cv: 900 };
    const money = n => (n < 0 ? '−' : '') + '$' + Math.abs(Math.round(n)).toLocaleString('en-US');
    const num = n => Math.round(n).toLocaleString('en-US');
    const svgNS = 'http://www.w3.org/2000/svg';

    function el(tag, attrs, text) {
        const e = document.createElementNS(svgNS, tag);
        for (const k in attrs) e.setAttribute(k, attrs[k]);
        if (text != null) e.textContent = text;
        return e;
    }

    function niceMax(v) {
        const mag = Math.pow(10, Math.floor(Math.log10(v)));
        const n = v / mag;
        const step = [1, 1.2, 1.6, 2, 2.4, 3, 4, 5, 6, 8, 10].find(s => n <= s);
        return step * mag;
    }

    function drawChart(CF, P, CV, PE) {
        const svg = $('chart');
        svg.innerHTML = '';
        const W = 560, H = 300, m = { l: 62, r: 16, t: 16, b: 40 };
        const iw = W - m.l - m.r, ih = H - m.t - m.b;
        const maxX = isFinite(PE) ? Math.max(10, Math.ceil((PE * 1.6) / 10) * 10) : 40;
        const maxY = niceMax(Math.max(P * maxX, CF + CV * maxX) * 1.05);
        const x = c => m.l + (c / maxX) * iw;
        const y = v => m.t + ih - (v / maxY) * ih;

        // Ejes y cuadrícula
        for (let i = 0; i <= 4; i++) {
            const v = (maxY / 4) * i;
            svg.append(el('line', { x1: m.l, x2: W - m.r, y1: y(v), y2: y(v), stroke: '#e3e8ef' }));
            svg.append(el('text', { x: m.l - 8, y: y(v) + 4, 'text-anchor': 'end' }, money(v)));
        }
        for (let i = 0; i <= 4; i++) {
            const c = (maxX / 4) * i;
            svg.append(el('text', { x: x(c), y: H - m.b + 18, 'text-anchor': 'middle' }, Math.round(c)));
        }
        svg.append(el('text', { x: m.l + iw / 2, y: H - 4, 'text-anchor': 'middle' }, 'Clientes al mes'));

        // Zonas de pérdida / utilidad
        if (isFinite(PE) && PE < maxX) {
            const pts = (from, to) => `${x(from)},${y(P * from)} ${x(to)},${y(P * to)} ${x(to)},${y(CF + CV * to)} ${x(from)},${y(CF + CV * from)}`;
            svg.append(el('polygon', { points: pts(0, PE), fill: 'rgba(239,68,68,.08)' }));
            svg.append(el('polygon', { points: pts(PE, maxX), fill: 'rgba(16,185,129,.10)' }));
            svg.append(el('text', { x: x(PE * 0.35), y: y(CF * 0.55), 'text-anchor': 'middle', fill: '#ef4444', style: 'fill:#ef4444;font-weight:600' }, 'Pérdida'));
            svg.append(el('text', { x: x((PE + maxX) / 2), y: y(P * (PE + maxX) / 2) - 18, 'text-anchor': 'middle', style: 'fill:#10b981;font-weight:600' }, 'Utilidad'));
        }

        // Líneas
        svg.append(el('line', { x1: x(0), x2: x(maxX), y1: y(CF), y2: y(CF), stroke: '#94a3b8', 'stroke-width': 2, 'stroke-dasharray': '5 4' }));
        svg.append(el('line', { x1: x(0), x2: x(maxX), y1: y(CF), y2: y(CF + CV * maxX), stroke: '#0f1b2d', 'stroke-width': 3, 'stroke-linecap': 'round' }));
        svg.append(el('line', { x1: x(0), x2: x(maxX), y1: y(0), y2: y(P * maxX), stroke: '#14a89a', 'stroke-width': 3, 'stroke-linecap': 'round' }));

        // Punto de equilibrio
        if (isFinite(PE) && PE <= maxX) {
            const px = x(PE), py = y(P * PE);
            svg.append(el('line', { x1: px, x2: px, y1: py, y2: m.t + ih, stroke: '#14a89a', 'stroke-dasharray': '3 3' }));
            svg.append(el('circle', { cx: px, cy: py, r: 7, fill: '#fff', stroke: '#14a89a', 'stroke-width': 3 }));
            const lbl = `${num(Math.ceil(PE))} clientes`;
            const left = px > m.l + 150;
            svg.append(el('text', { x: px + (left ? -12 : 12), y: py - 16, 'text-anchor': left ? 'end' : 'start', style: 'fill:#0f1b2d;font-weight:600;font-size:12px;paint-order:stroke;stroke:#fff;stroke-width:4px' }, 'Equilibrio · ' + lbl));
        }
    }

    function update() {
        const CF = +cf.value, P = +p.value, CV = +cv.value;
        $('cfOut').textContent = money(CF);
        $('pOut').textContent = money(P);
        $('cvOut').textContent = money(CV);

        const margin = P - CV;
        const PE = margin > 0 ? CF / margin : Infinity;
        const clients = Math.ceil(PE - 1e-9);

        if (isFinite(PE)) {
            $('peNum').textContent = num(clients);
            $('peRev').textContent = money(clients * P) + ' al mes';
            $('peMargin').textContent = money(margin) + ' al mes';
            const exact = Number.isInteger(+PE.toFixed(6)) ? num(PE) : PE.toFixed(1);
            $('peCalc').textContent = `${num(CF)} ÷ ${num(margin)} = ${exact}`;
        } else {
            $('peNum').textContent = '∞';
            $('peRev').textContent = 'No se alcanza';
            $('peMargin').textContent = money(margin) + ' al mes';
            $('peCalc').textContent = 'El precio debe ser mayor al costo variable';
        }

        // Escenarios
        const base = isFinite(PE) ? Math.max(10, Math.round(clients / 10) * 10) : 20;
        const rows = [base / 2, base, base * 1.5, base * 2].map(Math.round);
        $('scenarios').querySelector('tbody').innerHTML = rows.map(c => {
            const rev = c * P, cost = CF + CV * c, res = rev - cost;
            const cls = res > 0 ? 'pos' : res < 0 ? 'neg' : 'zero';
            const sign = res > 0 ? '+' : '';
            return `<tr><td>${c}</td><td>${money(rev)}</td><td>${money(cost)}</td><td class="${cls}">${sign}${money(res)}</td></tr>`;
        }).join('');

        // Tiempo para llegar: se suman 2 clientes nuevos cada mes
        if (isFinite(PE)) {
            let n = 0, loss = 0, months = 0;
            while (n < PE && months < 600) {
                n += 2; months++;
                loss += Math.max(0, CF + CV * n - P * n);
            }
            $('tMonths').textContent = months + (months === 1 ? ' mes' : ' meses');
            $('tLoss').textContent = money(loss);
        } else {
            $('tMonths').textContent = '—';
            $('tLoss').textContent = '—';
        }

        drawChart(CF, P, CV, PE);
    }

    [cf, p, cv].forEach(i => i.addEventListener('input', update));
    $('reset').addEventListener('click', () => {
        cf.value = DEF.cf; p.value = DEF.p; cv.value = DEF.cv; update();
    });
    update();
})();
