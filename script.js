/* Small enhancements only. The page works without it:
   reveal on scroll, a sticky header that marks the current section, footprints drawing in, and the legend linked to the map. */
(() => {
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const items = [...document.querySelectorAll('.reveal')];
    if (reduced || !('IntersectionObserver' in window)) items.forEach(el => el.classList.add('in'));
    else {
        const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px', threshold: 0.05 });
        items.forEach(el => io.observe(el));
    }

    // header: a rule once the page scrolls; mark the section in view
    const head = document.querySelector('.collar-top');
    const onScroll = () => head && head.classList.toggle('scrolled', scrollY > 8);
    addEventListener('scroll', onScroll, { passive: true }); onScroll();
    if ('IntersectionObserver' in window) {
        const links = [...document.querySelectorAll('.site-nav a[href^="#"]')];
        const live = new Set();
        const mark = () => { const id = [...live].pop(); links.forEach(a => { if (id && a.hash === '#' + id) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); }); };
        const so = new IntersectionObserver(es => { es.forEach(e => e.isIntersecting ? live.add(e.target.id) : live.delete(e.target.id)); mark(); }, { rootMargin: '-45% 0px -50% 0px' });
        links.forEach(a => { const t = document.querySelector(a.hash); t && so.observe(t); });
    }


    // ---------- life ----------
    // headline words rise in one by one
    const h1 = document.querySelector('.hello h1');
    if (h1 && !reduced) {
        const words = h1.textContent.trim().split(/\s+/);
        h1.setAttribute('aria-label', h1.textContent.trim());
        h1.innerHTML = words.map((w, i) => `<span class="w" aria-hidden="true"><span style="--i:${i}">${w}</span></span>`).join(' ');
    }
    // scroll progress
    const bar = document.querySelector('.progress');
    const prog = () => { const h = document.documentElement.scrollHeight - innerHeight; bar && bar.style.setProperty('--p', h > 0 ? scrollY / h : 0); };
    addEventListener('scroll', prog, { passive: true }); prog();
    const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
    // hero light follows the cursor
    const hello = document.querySelector('.hello'), bg = document.querySelector('.hello-bg');
    if (hello && bg && fine && !reduced) hello.addEventListener('pointermove', e => { const r = hello.getBoundingClientRect(); bg.style.setProperty('--mx', (e.clientX - r.left) + 'px'); bg.style.setProperty('--my', (e.clientY - r.top) + 'px'); });
    // buttons lean toward the cursor
    if (fine && !reduced) document.querySelectorAll('.cta').forEach(b => {
        const host = b.closest('.hello-actions') ? b : null; if (!host) return;
        b.addEventListener('pointermove', e => { const r = b.getBoundingClientRect(); b.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * .18}px, ${(e.clientY - r.top - r.height / 2) * .3}px)`; });
        b.addEventListener('pointerleave', () => { b.style.transform = ''; });
    });
    // reveal: section rules and the legend
    if ('IntersectionObserver' in window && !reduced) {
        const ro = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); ro.unobserve(e.target); } }), { threshold: .2 });
        document.querySelectorAll('.sec-head, .legend').forEach(el => ro.observe(el));
    } else document.querySelectorAll('.sec-head, .legend').forEach(el => el.classList.add('in'));



    // language switcher: remember the choice and keep the current section
    document.querySelectorAll('.lang a[data-lang]').forEach(a => a.addEventListener('click', () => {
        try { localStorage.setItem('lang', a.dataset.lang); } catch (e) {}
        // keep the reader's place: the hash if there is one, otherwise the section now on screen
        let h = location.hash;
        if (!h) { const ids = ['top', 'studies', 'tools', 'about', 'skills']; let best = null;
            ids.forEach(id => { const e = document.getElementById(id); if (e && e.getBoundingClientRect().top <= innerHeight * .35) best = id; });
            h = best && best !== 'top' ? '#' + best : ''; }
        a.href = a.href.split('#')[0] + h;
    }));
    // about: copy the email address, and say so
    document.querySelectorAll('[data-copy]').forEach(b => b.addEventListener('click', async () => {
        const label = b.querySelector('span'); if (!label) return; const was = b.dataset.label || (b.dataset.label = label.textContent); clearTimeout(b._t);
        try { await navigator.clipboard.writeText(b.dataset.copy); label.textContent = (window.I18N && window.I18N['Copied']) || 'Copied'; }
        catch (e) { location.href = 'mailto:' + b.dataset.copy; return; }
        b._t = setTimeout(() => { label.textContent = was; }, 1800);
    }));
    // research and products: one search box over both lists, topic filters over the research, a grid or row view
    const list = document.querySelector('#studies .inset-list');
    if (list) {
        const T = k => (window.I18N && window.I18N[k]) || k;
        const studies = [...list.querySelectorAll('.inset')];
        const products = [...document.querySelectorAll('#tools .inset')];
        const pills = [...document.querySelectorAll('.pf-f')];
        const views = [...document.querySelectorAll('.pf-v')];
        const q = document.getElementById('pf-q'), status = document.getElementById('pf-status'), reset = document.querySelector('.pf-reset');
        const empties = [...document.querySelectorAll('.pf-empty')];
        // text to search: title, description, tags and the "about" details, without accents and case
        const fold = t => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
        const words0 = c => { const k = c.cloneNode(true); k.querySelectorAll('summary, dt, .inset-n, .inset-actions').forEach(e => e.remove()); return fold(k.textContent.replace(/\s+/g, ' ')); };
        const hay = new Map([...studies, ...products].map(c => [c, words0(c)]));
        let first = true;
        let f = 'all';
        const topic = c => f === 'all' || c.dataset.cat === f;
        const hit = (c, words) => words.every(w => hay.get(c).includes(w));
        const apply = () => {
            const words = fold(q ? q.value : '').split(/\s+/).filter(Boolean);
            let ns = 0, np = 0;
            studies.forEach(c => { const on = topic(c) && hit(c, words); c.classList.toggle('pf-hide', !on); if (on) { ns++; if (!first) c.classList.add('in'); } });
            products.forEach(c => { const on = hit(c, words); c.classList.toggle('pf-hide', !on); if (on) { np++; if (!first) c.classList.add('in'); } });
            pills.forEach(p => { p.setAttribute('aria-pressed', String(p.dataset.filter === f));
                const n = p.querySelector('.pf-n'); if (n) n.textContent = studies.filter(c => (p.dataset.filter === 'all' || c.dataset.cat === p.dataset.filter) && hit(c, words)).length; });
            if (empties[0]) empties[0].hidden = ns > 0;
            if (empties[1]) empties[1].hidden = np > 0;
            if (status) status.textContent = T('Showing {a} of {b} studies and {c} of {d} products').replace('{a}', ns).replace('{b}', studies.length).replace('{c}', np).replace('{d}', products.length);
            if (reset) reset.hidden = !words.length && f === 'all';
            first = false;
        };
        let tq;
        if (q) q.addEventListener('input', () => { clearTimeout(tq); tq = setTimeout(apply, 120); });
        if (q) q.addEventListener('keydown', e => { if (e.key === 'Escape' && q.value) { clearTimeout(tq); q.value = ''; apply(); } });
        pills.forEach(p => p.addEventListener('click', () => { f = p.dataset.filter; apply(); }));
        if (reset) reset.addEventListener('click', () => { if (q) q.value = ''; f = 'all'; apply(); if (q) q.focus(); });
        const view = v => {
            list.classList.toggle('is-row', v === 'row');
            views.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.view === v)));
            try { localStorage.setItem('pf-view', v); } catch (e) {}
        };
        views.forEach(b => b.addEventListener('click', () => view(b.dataset.view)));
        try { if (localStorage.getItem('pf-view') === 'row') view('row'); } catch (e) {}
        apply();
    }
    // research interests: the moving line can be paused, and stays still with reduced motion
    const tw = document.querySelector('.ticker-wrap'), tb = tw && tw.querySelector('.ticker-toggle');
    if (tw && tb) {
        if (reduced) tb.hidden = true;
        tb.addEventListener('click', () => { const on = tb.dataset.paused !== 'true'; tb.dataset.paused = String(on); tw.classList.toggle('paused', on); });
    }
    // certificates: one card that turns to the next every five seconds (the progress line drives the timing);
    // arrows, swipe and the arrow keys step through; it pauses on hover, focus, off screen, or with reduced motion
    const cx = document.querySelector('.cx');
    if (cx) {
        const cards = [...cx.querySelectorAll('.cx-cards img')], bar = cx.querySelector('.cx-prog i'), stage = cx.querySelector('.cx-stage');
        const view = cx.querySelector('.cx-view'), vimg = view && view.querySelector('img');
        let cur = 0, seen = !('IntersectionObserver' in window), over = false, inside = false, swiped = false, paused = reduced, chose = false;
        const now = cx.querySelector('.cx-now'), pb = cx.querySelector('.cx-pause');
        const label = () => { if (now) now.textContent = (cards[cur].alt || '').replace(/^[^:]+:\s*/, '') + '  ·  ' + (cur + 1) + ' / ' + cards.length; };
        const restart = () => { cx.classList.remove('run'); void bar.offsetWidth; if (!paused) cx.classList.add('run'); };
        const hold = () => cx.classList.toggle('hold', paused || (!chose && (over || inside)) || !seen || document.hidden || (view && view.open));
        const sync = () => { if (vimg) { vimg.src = cards[cur].currentSrc || cards[cur].src; vimg.alt = cards[cur].alt; } };
        const go = (n, dir, auto) => {
            if (now) now.setAttribute('aria-live', auto ? 'off' : 'polite');
            const next = (n + cards.length) % cards.length; if (next === cur) return;
            cx.dataset.dir = String(dir);
            cards.forEach(c => c.classList.remove('out'));
            const prev = cards[cur]; prev.classList.remove('on'); prev.classList.add('out'); prev.setAttribute('aria-hidden', 'true');
            cur = next; const c = cards[cur]; c.classList.add('on'); c.removeAttribute('aria-hidden'); label();
            restart(); if (view && view.open) { sync(); if (!reduced) vimg.animate([{ opacity: .3, transform: `translateX(${dir * 18}px)` }, { opacity: 1, transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.2,.75,.15,1)' }); }
        };
        bar.addEventListener('animationend', () => go(cur + 1, 1, true));
        cx.querySelectorAll('.cx-step').forEach(b => b.addEventListener('click', () => go(cur + +b.dataset.step, +b.dataset.step)));
        cx.addEventListener('keydown', e => { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); const d = e.key === 'ArrowRight' ? 1 : -1; go(cur + d, d); } });
        let x0 = null;
        stage.addEventListener('pointerdown', e => { x0 = e.clientX; });
        stage.addEventListener('pointerup', e => { if (x0 === null) return; const dx = e.clientX - x0; x0 = null; swiped = Math.abs(dx) > 40; if (swiped) { const d = dx < 0 ? 1 : -1; go(cur + d, d); } });
        stage.addEventListener('pointercancel', () => { x0 = null; });
        stage.addEventListener('contextmenu', e => e.preventDefault());
        if (view && view.showModal) {
            cx.querySelector('.cx-zoom').addEventListener('click', () => { if (swiped) { swiped = false; return; } sync(); view.showModal(); hold(); });
            view.querySelector('.cx-close').addEventListener('click', () => view.close());
            view.addEventListener('click', e => { if (e.target === view) view.close(); });
            view.addEventListener('close', () => { hold(); cx.querySelector('.cx-zoom').focus({ preventScroll: true }); });
            view.addEventListener('contextmenu', e => e.preventDefault());
        } else if (view) cx.querySelector('.cx-zoom').hidden = true;
        cx.addEventListener('mouseenter', () => { over = true; hold(); }); cx.addEventListener('mouseleave', () => { over = false; chose = false; hold(); });
        cx.addEventListener('focusin', () => { inside = true; hold(); }); cx.addEventListener('focusout', e => { inside = cx.contains(e.relatedTarget); if (!inside) chose = false; hold(); });
        document.addEventListener('visibilitychange', hold);
        if ('IntersectionObserver' in window) new IntersectionObserver(es => { seen = es[0].isIntersecting; hold(); }, { threshold: .4 }).observe(cx);
        if (pb) { if (reduced) pb.hidden = true; pb.addEventListener('click', () => { paused = !paused; chose = !paused; pb.dataset.paused = String(paused); restart(); hold(); }); }
        label(); hold(); restart();
    }
    // about: stagger in when it scrolls into view
    const about = document.querySelector('.about');
    if (about) { if (reduced || !('IntersectionObserver' in window)) about.classList.add('in'); else { const ao = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { about.classList.add('in'); ao.disconnect(); } }), { threshold: .12 }); ao.observe(about); } }
    // map: live coordinates under the cursor (plate carrée; the extent is on .coord as data-extent)
    const mi = document.querySelector('.map-inner'), svg = mi && mi.querySelector('svg.sheet-map'), co = mi && mi.querySelector('.coord');
    if (mi && svg && co && fine) {
        mi.classList.add('crosshair');
        svg.addEventListener('pointermove', e => {
            const r = svg.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
            const [l0, l1, b0, b1] = (co.dataset.extent || '-1 26 3.5 18').split(' ').map(Number), lon = l0 + x * (l1 - l0), lat = b1 - y * (b1 - b0), m = mi.getBoundingClientRect();
            co.textContent = `${Math.abs(lat).toFixed(2)}°${lat >= 0 ? 'N' : 'S'}  ${Math.abs(lon).toFixed(2)}°${lon >= 0 ? 'E' : 'W'}`;
            co.style.setProperty('--cx', (e.clientX - m.left + 12) + 'px'); co.style.setProperty('--cy', (e.clientY - m.top + 12) + 'px'); co.classList.add('on');
        });
        svg.addEventListener('pointerleave', () => co.classList.remove('on'));
    }

    const sheet = document.querySelector('.sheet');
    if (!sheet) return;
    // footprints draw themselves once, when the sheet first shows
    if (!reduced) requestAnimationFrame(() => sheet.classList.add('drawn'));

    // legend <-> map: highlight one study everywhere it appears
    const set = n => {
        sheet.classList.toggle('focus', !!n);
        sheet.querySelectorAll('[data-n]').forEach(el => el.classList.toggle('on', el.dataset.n === n));
    };
    sheet.querySelectorAll('.leg, .fp, .badge').forEach(el => {
        el.addEventListener('mouseenter', () => set(el.dataset.n));
        el.addEventListener('mouseleave', () => set(null));
        el.addEventListener('focusin', () => set(el.dataset.n || (el.closest('[data-n]') || {}).dataset?.n));
        el.addEventListener('focusout', () => set(null));
    });
})();
