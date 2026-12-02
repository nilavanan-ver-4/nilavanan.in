/* CREATIVE STUDIO — showcase, manage panel, AI lab.
 * Data lives in studio/projects.js; edits made in the Manage panel are stored in THIS browser only
 * (localStorage + IndexedDB) until you Export and replace studio/projects.js. */
(function () {
    'use strict';
    var root = document.getElementById('studio');
    if (!root) return;

    var CATEGORIES = ['Video Production', 'Image Editing', 'Graphic Design', 'Photography', 'Audio Production', 'Sound Design', 'Motion Graphics',
        '2D/3D Animation', 'Visual Effects', 'Social Media Content', 'YouTube Thumbnails', 'Instagram Reels', 'Promotional Videos', 'Digital Storytelling'];
    var COLLECTIONS = {
        ai: { label: 'AI Creations', badge: 'AI Generated' },
        manual: { label: 'My Creations', badge: 'Handmade' },
        hybrid: { label: 'Hybrid Creations', badge: 'AI + Manual' }
    };
    var KIND_ICON = { image: 'image', video: 'movie', audio: 'graphic_eq' };
    var LS_PROJECTS = 'studio.projects.v1', LS_AI = 'studio.ai.settings.v1', SS_KEY = 'studio.ai.key';
    var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

    /* ---------- tiny helpers ---------- */
    function h(tag, props, kids) {
        var el = document.createElement(tag);
        Object.keys(props || {}).forEach(function (k) {
            var v = props[k];
            if (v == null || v === false) return;
            if (k === 'class') el.className = v;
            else if (k === 'text') el.textContent = v;
            else if (k.slice(0, 2) === 'on') el.addEventListener(k.slice(2), v);
            else if (k === 'style') el.style.cssText = v;
            else el.setAttribute(k, v === true ? '' : v);
        });
        [].concat(kids || []).forEach(function (c) { if (c != null) el.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
        return el;
    }
    function icon(name) { return h('span', { class: 'material-symbols-outlined', 'aria-hidden': 'true', text: name }); }
    function hexToRgb(hex) {
        var m = /^#?([0-9a-f]{6})$/i.exec(hex || ''); if (!m) return '168 85 247';
        var n = parseInt(m[1], 16); return (n >> 16) + ' ' + ((n >> 8) & 255) + ' ' + (n & 255);
    }
    function safeSrc(u) {   // allow relative paths, http(s), blob:, idb:, data:image
        u = String(u || '').trim(); if (!u) return '';
        if (/^(https?:|blob:|idb:|data:image\/)/i.test(u)) return u;
        return /^[a-z][a-z0-9+.-]*:/i.test(u) ? '' : u;
    }
    function safeLink(u) { u = String(u || '').trim(); return /^https?:\/\//i.test(u) ? u : ''; }
    function uid() { return 'p-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
    function lsGet(k, d) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }
    function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }

    /* ---------- IndexedDB for uploaded media ---------- */
    var dbp = null;
    function db() {
        if (!dbp) dbp = new Promise(function (res, rej) {
            if (!window.indexedDB) return rej(new Error('IndexedDB unavailable'));
            var r = indexedDB.open('studio-media', 1);
            r.onupgradeneeded = function () { r.result.createObjectStore('files'); };
            r.onsuccess = function () { res(r.result); }; r.onerror = function () { rej(r.error); };
        });
        return dbp;
    }
    function idb(mode, fn) {
        return db().then(function (d) {
            return new Promise(function (res, rej) {
                var tx = d.transaction('files', mode), req = fn(tx.objectStore('files'));
                tx.oncomplete = function () { res(req && req.result); }; tx.onerror = function () { rej(tx.error); };
            });
        });
    }
    var urlCache = {};
    function resolveSrc(src) {   // -> Promise<string url>
        src = safeSrc(src);
        if (!/^idb:/.test(src)) return Promise.resolve(src);
        if (urlCache[src]) return Promise.resolve(urlCache[src]);
        return idb('readonly', function (s) { return s.get(src.slice(4)); }).then(function (rec) {
            if (!rec) return ''; return (urlCache[src] = URL.createObjectURL(rec.blob));
        }).catch(function () { return ''; });
    }
    function storeFile(file) {
        var id = uid();
        return idb('readwrite', function (s) { return s.put({ blob: file, name: id + '-' + file.name.replace(/[^\w.\-]+/g, '_') }, id); }).then(function () { return 'idb:' + id; });
    }

    /* ---------- state ---------- */
    var projects = loadProjects();
    var filter = { col: 'all', cat: 'all' };
    function loadProjects() {
        var saved = lsGet(LS_PROJECTS, null);
        return Array.isArray(saved) ? saved : JSON.parse(JSON.stringify(window.STUDIO_PROJECTS || []));
    }
    function persist() { if (!lsSet(LS_PROJECTS, projects)) toast('Could not save in this browser (storage full or blocked).', true); }

    /* ---------- skeleton ---------- */
    var gridEl, countEl, tabsEl, chipsEl, statusEl;
    function build() {
        root.textContent = '';
        var legend = h('div', { class: 'st-legend', 'aria-label': 'Project labels' }, [
            h('span', { class: 'st-badge ai', text: 'AI Generated' }), h('span', { class: 'st-badge manual', text: 'Handmade' }), h('span', { class: 'st-badge hybrid', text: 'AI + Manual' })]);
        tabsEl = h('div', { class: 'st-tabs', role: 'tablist', 'aria-label': 'Collections' });
        chipsEl = h('div', { class: 'st-chips', role: 'group', 'aria-label': 'Categories' });
        countEl = h('div', { class: 'st-count', 'aria-live': 'polite' });
        gridEl = h('div', { class: 'st-grid', id: 'studio-grid' });
        root.appendChild(h('div', { class: 'st-wrap' }, [
            h('div', { class: 'st-eyebrow', text: 'Creative Studio' }),
            h('h2', { class: 'st-title', text: 'Where AI assists and hands finish.' }),
            h('p', { class: 'st-lead', text: 'Video, image, audio, design and motion work in three clearly separated collections: pieces generated with AI, pieces made entirely by hand, and hybrids where AI supplied raw material and manual editing shaped the result.' }),
            legend, tabsEl, chipsEl, countEl, gridEl,
            h('div', { class: 'st-toolbar' }, [
                h('button', { class: 'st-btn primary', type: 'button', onclick: function () { openManage('projects'); } }, [icon('tune'), 'Manage studio']),
                h('button', { class: 'st-btn', type: 'button', onclick: function () { openManage('ai'); } }, [icon('auto_awesome'), 'AI lab'])])
        ]));
        renderFilters(); renderGrid();
    }

    function renderFilters() {
        tabsEl.textContent = '';
        [['all', 'All']].concat(Object.keys(COLLECTIONS).map(function (k) { return [k, COLLECTIONS[k].label]; })).forEach(function (t, i, arr) {
            var n = t[0] === 'all' ? projects.length : projects.filter(function (p) { return p.collection === t[0]; }).length;
            tabsEl.appendChild(h('button', {
                class: 'st-tab', type: 'button', role: 'tab', 'aria-selected': String(filter.col === t[0]), text: t[1] + ' (' + n + ')',
                onclick: function () { filter.col = t[0]; renderFilters(); renderGrid(); },
                onkeydown: function (e) {
                    var d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (!d) return;
                    filter.col = arr[(i + d + arr.length) % arr.length][0]; renderFilters(); renderGrid(); tabsEl.querySelector('[aria-selected=true]').focus();
                }
            }));
        });
        chipsEl.textContent = '';
        ['all'].concat(CATEGORIES).forEach(function (c) {
            chipsEl.appendChild(h('button', { class: 'st-chip', type: 'button', 'aria-pressed': String(filter.cat === c), text: c === 'all' ? 'All categories' : c,
                onclick: function () { filter.cat = c; renderFilters(); renderGrid(); } }));
        });
    }

    function badge(col) { return h('span', { class: 'st-badge ' + col, text: (COLLECTIONS[col] || COLLECTIONS.manual).badge }); }

    function card(p, i) {
        var kind = (p.media && p.media.kind) || 'image', rgb = hexToRgb(p.color);
        var media = h('div', { class: 'st-media' });
        var ph = h('div', { class: 'st-ph' }, [icon(KIND_ICON[kind] || 'image')]);
        media.appendChild(ph);
        var thumb = kind === 'image' ? p.media.src : p.media.poster;   // video/audio never preload in the grid
        if (thumb) resolveSrc(thumb).then(function (u) {
            if (!u) return;
            var img = h('img', { alt: '', loading: 'lazy', decoding: 'async', src: u });
            img.addEventListener('load', function () { ph.remove(); }); media.insertBefore(img, media.firstChild);
        });
        media.appendChild(h('div', { class: 'st-badge-pos' }, [badge(p.collection)]));
        media.appendChild(h('span', { class: 'st-kind', title: kind }, [icon(KIND_ICON[kind] || 'image')]));
        var el = h('article', { class: 'st-card', tabindex: '0', role: 'button', 'aria-label': 'Open ' + p.title, style: '--c:' + rgb + ';animation-delay:' + Math.min(i, 12) * 45 + 'ms',
            onclick: function () { openDetail(p, el); },
            onkeydown: function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openDetail(p, el); } } }, [
            media,
            h('div', { class: 'st-body' }, [h('div', { class: 'st-meta', text: p.category + (p.type ? ' · ' + p.type : '') }), h('h3', { text: p.title }), h('p', { text: p.description || '' })])
        ]);
        return el;
    }

    function renderGrid() {
        var list = projects.filter(function (p) { return (filter.col === 'all' || p.collection === filter.col) && (filter.cat === 'all' || p.category === filter.cat); });
        gridEl.textContent = '';
        countEl.textContent = list.length + ' project' + (list.length === 1 ? '' : 's') + (filter.cat !== 'all' ? ' in ' + filter.cat : '');
        if (!list.length) gridEl.appendChild(h('div', { class: 'st-empty', text: 'Nothing here yet. Use “Manage studio” to add a project to this collection.' }));
        list.forEach(function (p, i) { gridEl.appendChild(card(p, i)); });
    }

    /* 3D tilt + light follow on cards (mouse only) */
    gridCursor();
    function gridCursor() {
        root.addEventListener('pointermove', function (e) {
            if (e.pointerType === 'touch') return;
            var c = e.target.closest && e.target.closest('.st-card'); if (!c) return;
            var r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
            c.style.setProperty('--mx', (x * 100) + '%'); c.style.setProperty('--my', (y * 100) + '%');
            if (!reduce) c.style.transform = 'perspective(1000px) rotateY(' + ((x - .5) * 5) + 'deg) rotateX(' + ((.5 - y) * 5) + 'deg)';
        }, { passive: true });
        root.addEventListener('pointerout', function (e) { var c = e.target.closest && e.target.closest('.st-card'); if (c && !c.contains(e.relatedTarget)) c.style.transform = ''; });
    }

    /* ---------- overlays ---------- */
    var lastFocus = null, openOverlay = null;
    function overlay(content, label) {
        closeOverlay();
        lastFocus = document.activeElement;
        var close = h('button', { class: 'st-close', type: 'button', 'aria-label': 'Close', onclick: closeOverlay }, [icon('close')]);
        var panel = h('div', { class: 'st-panel', role: 'dialog', 'aria-modal': 'true', 'aria-label': label }, [close].concat(content));
        var ov = h('div', { class: 'st-overlay open', onclick: function (e) { if (e.target === ov) closeOverlay(); } }, [panel]);
        document.body.appendChild(ov); document.body.style.overflow = 'hidden'; openOverlay = ov; close.focus();
        ov.addEventListener('keydown', function (e) {   // focus trap
            if (e.key !== 'Tab') return;
            var f = [].slice.call(ov.querySelectorAll('button,a[href],input,select,textarea,audio[controls],video[controls]')).filter(function (n) { return !n.disabled && n.offsetParent !== null; });
            if (!f.length) return;
            if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
            else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
        });
        return panel;
    }
    function closeOverlay() {
        if (!openOverlay) return;
        openOverlay.querySelectorAll('video,audio').forEach(function (m) { m.pause(); });
        openOverlay.remove(); openOverlay = null; document.body.style.overflow = '';
        if (lastFocus && lastFocus.focus) lastFocus.focus();
    }
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeOverlay(); });

    var toastEl;
    function toast(msg, err) {
        if (!toastEl) { toastEl = h('div', { role: 'status', 'aria-live': 'polite', style: 'position:fixed;left:50%;bottom:1.5rem;transform:translateX(-50%);z-index:120;padding:.7rem 1.1rem;border-radius:999px;font:600 .85rem Inter,sans-serif;color:#fff;background:rgba(20,6,36,.95);border:1px solid rgba(168,85,247,.7);max-width:92vw;text-align:center' }); document.body.appendChild(toastEl); }
        toastEl.textContent = msg; toastEl.style.borderColor = err ? '#fb7185' : 'rgba(168,85,247,.7)'; toastEl.style.display = 'block';
        clearTimeout(toast.t); toast.t = setTimeout(function () { toastEl.style.display = 'none'; }, 3800);
    }

    function openDetail(p, opener) {
        var kind = (p.media && p.media.kind) || 'image', stage = h('div', { class: 'st-stage' });
        var wave = null;
        var panelKids = [];
        if (kind === 'audio') {
            wave = h('div', { class: 'st-wave', 'aria-hidden': 'true' }); for (var i = 0; i < 40; i++) wave.appendChild(h('i', { style: 'animation-delay:' + (i * 53 % 700) + 'ms;animation-duration:' + (600 + i * 37 % 500) + 'ms' }));
        }
        function fill(url) {
            stage.textContent = '';
            if (!url) { stage.appendChild(h('div', { class: 'st-ph', style: '--c:' + hexToRgb(p.color) + ';width:100%;height:100%' }, [icon(KIND_ICON[kind] || 'image')])); stage.appendChild(h('span', { class: 'st-tag', text: 'No media attached yet' })); return; }
            if (kind === 'video') stage.appendChild(h('video', { controls: true, preload: 'metadata', playsinline: true, src: url, poster: safeSrc(p.media.poster) && !/^idb:/.test(p.media.poster) ? p.media.poster : null }));
            else if (kind === 'audio') {
                var a = h('audio', { controls: true, preload: 'none', src: url });
                a.addEventListener('play', function () { stage.classList.add('st-audio-playing'); wave.classList.add('st-audio-playing'); });
                a.addEventListener('pause', function () { wave.classList.remove('st-audio-playing'); });
                stage.appendChild(a);
            } else stage.appendChild(h('img', { src: url, alt: p.title }));
        }
        stage.style.position = 'relative'; fill('');
        resolveSrc(p.media && p.media.src).then(fill);
        var link = safeLink(p.link);
        var body = [
            h('div', { style: 'margin:.2rem 2.6rem 1rem 0' }, [badge(p.collection), h('h3', { style: 'font-size:1.8rem;font-weight:900;margin:.6rem 0 .2rem;color:#fff', text: p.title }),
                h('div', { class: 'st-meta', text: [p.category, p.type, p.year].filter(Boolean).join(' · ') })]),
            stage, wave,
            h('p', { style: 'color:rgba(255,255,255,.8);line-height:1.7;margin:.6rem 0', text: p.description || '' }),
            h('div', { class: 'st-tags' }, (p.tools || []).map(function (t) { return h('span', { class: 'st-tag', text: t }); })),
            h('div', { class: 'st-toolbar', style: 'margin-top:1rem' }, [
                link ? h('a', { class: 'st-btn primary', href: link, target: '_blank', rel: 'noopener noreferrer' }, [icon('open_in_new'), 'View project']) : null,
                h('button', { class: 'st-btn', type: 'button', onclick: function () { openManage('edit', p.id); } }, [icon('edit'), 'Edit'])])
        ];
        var panel = overlay(body, p.title); panel.style.setProperty('--s-purple', hexToRgb(p.color));
        lastFocus = opener;
    }

    /* ---------- manage panel ---------- */
    function openManage(tab, id) {
        var panel = overlay([], 'Manage Creative Studio');
        var tabs = h('div', { class: 'st-tabs-lite', role: 'tablist' }), body = h('div');
        panel.appendChild(h('h3', { style: 'font-size:1.5rem;font-weight:900;margin:0 2.6rem .4rem 0;color:#fff', text: 'Manage Creative Studio' }));
        panel.appendChild(h('p', { class: 'st-note', text: 'Changes are saved in this browser only. When you are happy, open the Data tab, export, and replace studio/projects.js to publish them for all visitors.' }));
        panel.appendChild(tabs); panel.appendChild(body);
        var cur = tab === 'edit' ? 'projects' : tab;
        function show(t, editId) {
            cur = t; tabs.textContent = '';
            [['projects', 'Projects'], ['ai', 'AI lab'], ['data', 'Data']].forEach(function (x) {
                tabs.appendChild(h('button', { class: 'st-tab', type: 'button', role: 'tab', 'aria-selected': String(cur === x[0]), text: x[1], onclick: function () { show(x[0]); } }));
            });
            body.textContent = '';
            if (t === 'projects') body.appendChild(editId !== undefined ? editor(editId, function () { show('projects'); }) : projectList(show));
            if (t === 'ai') body.appendChild(aiLab());
            if (t === 'data') body.appendChild(dataTab(show));
        }
        show(cur, tab === 'edit' ? id : undefined);
    }

    function projectList(show) {
        var list = h('div', { class: 'st-list' });
        projects.forEach(function (p) {
            list.appendChild(h('div', { class: 'st-row' }, [
                h('div', {}, [badge(p.collection), h('div', { style: 'margin-top:.35rem;font-weight:700', text: p.title })]),
                h('div', { style: 'display:flex;gap:.4rem' }, [
                    h('button', { class: 'st-btn', type: 'button', onclick: function () { show('projects', p.id); } }, [icon('edit'), 'Edit']),
                    h('button', { class: 'st-btn danger', type: 'button', 'aria-label': 'Delete ' + p.title, onclick: function () {
                        if (!confirm('Delete “' + p.title + '” from this browser’s copy?')) return;
                        projects = projects.filter(function (x) { return x.id !== p.id; }); persist(); renderFilters(); renderGrid(); show('projects');
                    } }, [icon('delete')])])]));
        });
        if (!projects.length) list.appendChild(h('div', { class: 'st-empty', text: 'No projects.' }));
        return h('div', {}, [h('button', { class: 'st-btn primary', type: 'button', onclick: function () { show('projects', null); } }, [icon('add'), 'New project']), list]);
    }

    function field(label, input, wide) { return h('label', { class: wide ? 'wide' : '' }, [label, input]); }
    function editor(id, done) {
        var p = id ? projects.filter(function (x) { return x.id === id; })[0] : null;
        p = p || { id: uid(), title: '', description: '', collection: 'manual', category: CATEGORIES[0], type: '', tools: [], year: new Date().getFullYear(), media: { kind: 'image', src: '', poster: '' }, link: '', color: '#a855f7' };
        var f = {};
        f.title = h('input', { type: 'text', required: true, maxlength: '120', value: p.title });
        f.collection = h('select', {}, Object.keys(COLLECTIONS).map(function (k) { return h('option', { value: k, text: COLLECTIONS[k].label + ' — ' + COLLECTIONS[k].badge, selected: p.collection === k }); }));
        f.category = h('select', {}, CATEGORIES.map(function (c) { return h('option', { value: c, text: c, selected: p.category === c }); }));
        f.type = h('input', { type: 'text', maxlength: '80', value: p.type || '', placeholder: 'Short film, poster, jingle…' });
        f.tools = h('input', { type: 'text', value: (p.tools || []).join(', '), placeholder: 'Comma separated' });
        f.kind = h('select', {}, ['image', 'video', 'audio'].map(function (k) { return h('option', { value: k, text: k, selected: p.media.kind === k }); }));
        f.src = h('input', { type: 'text', value: p.media.src || '', placeholder: 'studio/media/file.mp4 or https://…' });
        f.file = h('input', { type: 'file', accept: 'image/*,video/*,audio/*' });
        f.poster = h('input', { type: 'text', value: p.media.poster || '', placeholder: 'Thumbnail path or URL (video/audio)' });
        f.posterFile = h('input', { type: 'file', accept: 'image/*' });
        f.link = h('input', { type: 'url', value: p.link || '', placeholder: 'https://…' });
        f.color = h('input', { type: 'color', value: /^#[0-9a-f]{6}$/i.test(p.color) ? p.color : '#a855f7' });
        f.year = h('input', { type: 'number', min: '1990', max: '2100', value: p.year || '' });
        f.description = h('textarea', { rows: '4', maxlength: '800' }); f.description.value = p.description || '';
        var status = h('div', { class: 'st-status', role: 'status' });
        var form = h('form', { class: 'st-form', onsubmit: function (e) {
            e.preventDefault();
            var upload = function (inp, cur) { return inp.files[0] ? storeFile(inp.files[0]) : Promise.resolve(cur); };
            Promise.all([upload(f.file, f.src.value.trim()), upload(f.posterFile, f.poster.value.trim())]).then(function (r) {
                var next = { id: p.id, title: f.title.value.trim(), description: f.description.value.trim(), collection: f.collection.value, category: f.category.value, type: f.type.value.trim(),
                    tools: f.tools.value.split(',').map(function (s) { return s.trim(); }).filter(Boolean), year: f.year.value ? Number(f.year.value) : '', link: f.link.value.trim(),
                    color: f.color.value, media: { kind: f.kind.value, src: r[0], poster: r[1] } };
                if (f.file.files[0] && !f.kind.dataset.touched) { var t = f.file.files[0].type.split('/')[0]; if (KIND_ICON[t]) next.media.kind = t; }
                var idx = projects.map(function (x) { return x.id; }).indexOf(p.id);
                if (idx < 0) projects.unshift(next); else projects[idx] = next;
                persist(); renderFilters(); renderGrid(); toast('Saved “' + next.title + '”'); done();
            }).catch(function (err) { status.className = 'st-status err'; status.textContent = 'Upload failed: ' + err.message; });
        } }, [
            field('Title', f.title), field('Collection', f.collection), field('Category', f.category), field('Project type', f.type), field('Tools / software', f.tools), field('Year', f.year),
            field('Media type', f.kind), field('Media file or URL', f.src), field('…or upload media (this browser)', f.file),
            field('Thumbnail / poster', f.poster), field('…or upload thumbnail', f.posterFile), field('External link', f.link),
            field('Accent colour', f.color), field('Description', f.description, true), status,
            h('div', { class: 'wide st-toolbar', style: 'margin:0' }, [h('button', { class: 'st-btn primary', type: 'submit' }, [icon('save'), 'Save project']), h('button', { class: 'st-btn', type: 'button', onclick: done }, 'Cancel')])
        ]);
        f.kind.addEventListener('change', function () { f.kind.dataset.touched = '1'; });
        return form;
    }

    /* ---------- AI lab ---------- */
    var BRIEFS = {
        'Video Production': 'a video with shot list, pacing and a 3-act structure', 'Image Editing': 'an image edit with before/after intent and retouching notes',
        'Graphic Design': 'a graphic layout with hierarchy, grid and type pairing', 'Photography': 'a photo concept with lighting, lens and composition notes',
        'Audio Production': 'an audio piece with structure, instrumentation and mix notes', 'Sound Design': 'a sound-design palette with layers, textures and transitions',
        'Motion Graphics': 'a motion-graphics sequence with timing, easing and transitions', '2D/3D Animation': 'an animation with character/object beats and camera moves',
        'Visual Effects': 'a VFX shot with plate requirements, elements and compositing passes', 'Social Media Content': 'a social post series with hooks, copy and visuals',
        'YouTube Thumbnails': 'a thumbnail with focal subject, contrast, text (max 4 words) and emotion', 'Instagram Reels': 'a reel with hook in the first 2 seconds, beats and captions',
        'Promotional Videos': 'a promo with problem, solution, proof and call to action', 'Digital Storytelling': 'a story with character, conflict, arc and medium choices'
    };
    function aiLab() {
        var cfg = lsGet(LS_AI, { endpoint: 'https://api.openai.com/v1/images/generations', model: '', size: '1024x1024' });
        var ep = h('input', { type: 'url', value: cfg.endpoint, placeholder: 'https://…/v1/images/generations' });
        var model = h('input', { type: 'text', value: cfg.model, placeholder: 'Model id from your provider' });
        var size = h('input', { type: 'text', value: cfg.size });
        var key = h('input', { type: 'password', autocomplete: 'off', value: sessionStorage.getItem(SS_KEY) || '', placeholder: 'Paste your key (kept for this tab only)' });
        var prompt = h('textarea', { rows: '3', placeholder: 'Describe the image you want to generate…' });
        var out = h('div', { class: 'st-ai-out' }), status = h('div', { class: 'st-status', role: 'status' });
        var gen = h('button', { class: 'st-btn primary', type: 'button' }, [icon('auto_awesome'), 'Generate image']);
        function connected() { return /^https:\/\/|^http:\/\/localhost/i.test(ep.value) && model.value.trim() && key.value.trim(); }
        function sync() { gen.disabled = !connected() || !prompt.value.trim(); status.className = 'st-status'; status.textContent = connected() ? '' : 'Not connected — add an endpoint, model and API key to enable generation.'; }
        [ep, model, key, prompt].forEach(function (i) { i.addEventListener('input', sync); });
        gen.addEventListener('click', function () {
            lsSet(LS_AI, { endpoint: ep.value.trim(), model: model.value.trim(), size: size.value.trim() });
            try { sessionStorage.setItem(SS_KEY, key.value.trim()); } catch (e) { /* ignore */ }
            gen.disabled = true; status.className = 'st-status'; status.textContent = 'Generating…'; out.textContent = '';
            fetch(ep.value.trim(), { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + key.value.trim() },
                body: JSON.stringify({ model: model.value.trim(), prompt: prompt.value.trim(), size: size.value.trim() || '1024x1024', n: 1 }) })
                .then(function (r) { return r.json().then(function (j) { if (!r.ok) throw new Error((j && j.error && (j.error.message || j.error)) || ('HTTP ' + r.status)); return j; }); })
                .then(function (j) {
                    var d = j && j.data && j.data[0]; if (!d) throw new Error('Unexpected response shape (expected data[0].url or data[0].b64_json).');
                    var src = d.b64_json ? 'data:image/png;base64,' + d.b64_json : safeSrc(d.url);
                    if (!src) throw new Error('Provider returned no usable image.');
                    status.textContent = 'Done. Review it, then save it into a collection.';
                    var col = h('select', {}, [h('option', { value: 'ai', text: 'AI Creations' }), h('option', { value: 'hybrid', text: 'Hybrid Creations (I will edit it)' })]);
                    out.appendChild(h('img', { src: src, alt: 'Generated preview: ' + prompt.value.trim().slice(0, 80) }));
                    out.appendChild(h('div', { class: 'st-toolbar', style: 'margin:0' }, [col, h('button', { class: 'st-btn', type: 'button', onclick: function () { saveGenerated(src, col.value, prompt.value.trim()); } }, [icon('bookmark_add'), 'Save to studio'])]));
                })
                .catch(function (err) { status.className = 'st-status err'; status.textContent = 'Generation failed: ' + err.message; })
                .then(sync);
        });
        sync();
        /* brief builder — works without any API */
        var bcat = h('select', {}, CATEGORIES.map(function (c) { return h('option', { value: c, text: c }); }));
        var idea = h('input', { type: 'text', placeholder: 'One-line idea, e.g. “launch teaser for a coffee brand”' });
        var style = h('input', { type: 'text', placeholder: 'Mood / style, e.g. neon noir, warm documentary' });
        var brief = h('textarea', { rows: '6', readonly: true, 'aria-label': 'Generated brief' });
        function makeBrief() {
            brief.value = 'Create ' + BRIEFS[bcat.value] + '.\nIdea: ' + (idea.value || '—') + '\nStyle: ' + (style.value || '—') + '\nPalette hint: electric purple, magenta, neon cyan, coral on deep black.\nDeliver: 3 distinct directions, each with a one-paragraph rationale and a list of assets I should finish by hand.';
        }
        [bcat, idea, style].forEach(function (i) { i.addEventListener('input', makeBrief); }); makeBrief();
        var chips = h('div', { class: 'st-tags' }, ['Cinematic neon city at night', 'Abstract audio-wave poster', 'Retro VHS title card', 'Futuristic podcast cover'].map(function (s) {
            return h('button', { class: 'st-chip', type: 'button', text: s, onclick: function () { prompt.value = s; sync(); } });
        }));
        return h('div', {}, [
            h('p', { class: 'st-note', text: 'Image generation uses any OpenAI-compatible images endpoint that you configure. Nothing is bundled or hardcoded, and no AI feature runs until you connect a service. Your key stays in this tab’s session storage and is sent only to the endpoint above. For a public deployment, put the provider behind your own server instead of using a key in the browser. Video and audio generation are provider-specific — use the brief builder below to prepare prompts for those tools.' }),
            h('div', { class: 'st-form', style: 'margin-top:1rem' }, [field('Endpoint (https)', ep), field('Model', model), field('Size', size), field('API key', key), field('Prompt', prompt, true)]),
            chips, h('div', { class: 'st-toolbar', style: 'margin:.5rem 0' }, [gen]), status, out,
            h('h4', { style: 'margin:1.6rem 0 .6rem;font-weight:800;color:#fff', text: 'Creative brief builder (no API needed)' }),
            h('div', { class: 'st-form' }, [field('Category', bcat), field('Idea', idea), field('Style', style), field('Brief', brief, true)]),
            h('div', { class: 'st-toolbar' }, [h('button', { class: 'st-btn', type: 'button', onclick: function () { if (navigator.clipboard) navigator.clipboard.writeText(brief.value).then(function () { toast('Brief copied'); }); } }, [icon('content_copy'), 'Copy brief'])])
        ]);
    }
    function saveGenerated(src, col, promptText) {
        var done = function (finalSrc) {
            projects.unshift({ id: uid(), title: promptText.slice(0, 60) || 'Generated image', description: 'Prompt: ' + promptText, collection: col, category: 'Image Editing', type: 'AI-generated image',
                tools: ['AI image model'], year: new Date().getFullYear(), media: { kind: 'image', src: finalSrc, poster: '' }, link: '', color: '#ec4899' });
            persist(); renderFilters(); renderGrid(); toast('Saved. Edit it from the Projects tab to set category and tools.');
        };
        if (/^data:image\//.test(src)) fetch(src).then(function (r) { return r.blob(); }).then(function (b) { return storeFile(new File([b], 'generated.png', { type: b.type })); }).then(done).catch(function () { toast('Could not store the image.', true); });
        else done(src);   // remote URL (providers often expire these — download and re-upload for permanence)
    }

    /* ---------- data tab ---------- */
    function download(name, blob) { var a = h('a', { href: URL.createObjectURL(blob), download: name }); document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000); }
    function dataTab(show) {
        var uploads = projects.reduce(function (n, p) { return n + (/^idb:/.test(p.media.src) ? 1 : 0) + (/^idb:/.test(p.media.poster) ? 1 : 0); }, 0);
        function exportJs() {
            var copy = JSON.parse(JSON.stringify(projects)), jobs = [];
            copy.forEach(function (p) { ['src', 'poster'].forEach(function (k) {
                if (/^idb:/.test(p.media[k])) jobs.push(idb('readonly', function (s) { return s.get(p.media[k].slice(4)); }).then(function (rec) { p.media[k] = rec ? 'studio/media/' + rec.name : ''; }));
            }); });
            Promise.all(jobs).then(function () {
                download('projects.js', new Blob(['window.STUDIO_PROJECTS = ' + JSON.stringify(copy, null, 2) + ';\n'], { type: 'text/javascript' }));
                toast('Exported. Replace studio/projects.js with this file.');
            });
        }
        function exportMedia() {
            var jobs = [];
            projects.forEach(function (p) { ['src', 'poster'].forEach(function (k) { if (/^idb:/.test(p.media[k])) jobs.push(idb('readonly', function (s) { return s.get(p.media[k].slice(4)); })); }); });
            Promise.all(jobs).then(function (recs) { recs.forEach(function (r, i) { if (r) setTimeout(function () { download(r.name, r.blob); }, i * 350); }); toast('Put the downloaded files in studio/media/'); });
        }
        var imp = h('input', { type: 'file', accept: '.js,.json', 'aria-label': 'Import projects file' });
        imp.addEventListener('change', function () {
            var fl = imp.files[0]; if (!fl) return;
            fl.text().then(function (t) {
                var m = t.replace(/^\s*window\.STUDIO_PROJECTS\s*=\s*/, '').replace(/;\s*$/, ''), data = JSON.parse(m);
                if (!Array.isArray(data)) throw new Error('Expected an array of projects.');
                projects = data.filter(function (p) { return p && p.title; }).map(function (p) { p.id = p.id || uid(); p.media = p.media || { kind: 'image', src: '', poster: '' }; return p; });
                persist(); renderFilters(); renderGrid(); toast('Imported ' + projects.length + ' projects'); show('projects');
            }).catch(function (e) { toast('Import failed: ' + e.message, true); });
        });
        return h('div', {}, [
            h('p', { class: 'st-note', text: 'Publishing workflow: (1) Export projects.js and replace studio/projects.js. (2) If you uploaded files here, “Download uploaded media” and place them in studio/media/ — the export already points at those paths. (3) Deploy your site as usual. Uploaded files and edits never leave this browser until you do that.' }),
            h('div', { class: 'st-toolbar' }, [
                h('button', { class: 'st-btn primary', type: 'button', onclick: exportJs }, [icon('download'), 'Export projects.js']),
                h('button', { class: 'st-btn', type: 'button', disabled: !uploads, onclick: exportMedia }, [icon('perm_media'), 'Download uploaded media (' + uploads + ')']),
                h('button', { class: 'st-btn danger', type: 'button', onclick: function () {
                    if (!confirm('Discard this browser’s edits and reload studio/projects.js?')) return;
                    try { localStorage.removeItem(LS_PROJECTS); } catch (e) { /* ignore */ }
                    projects = JSON.parse(JSON.stringify(window.STUDIO_PROJECTS || [])); renderFilters(); renderGrid(); toast('Reset to studio/projects.js'); show('projects');
                } }, [icon('restart_alt'), 'Reset to file'])]),
            h('div', { class: 'st-form', style: 'margin-top:1rem' }, [field('Import projects.js / .json', imp, true)])
        ]);
    }

    build();
    window.CreativeStudio = { refresh: function () { renderFilters(); renderGrid(); } };
})();
