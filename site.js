/* La Tangoteca — the website's moving parts.
   No framework and no network: everything a visitor touches runs in the page.

   0. The two versions of the page: the button that switches between light and dark blue.
   1. The night: the opening screen's ribbon, a milonga drawn the way the app's queue draws it.
   2. The graphics: pieces of the app's interface drawn again for the page, one for each tool the
      page describes. They are not screenshots and not a simulator: each shows one thing, and
      some answer to the visitor. Nothing plays sound.
      They follow the app's own rules and words, read from its code on 2026-12-04:
        · a tanda names itself from its songs: orchestra · kind · years   (TandasPanel derivedName)
        · the DJ queue colours a tanda by genre                           (store DEFAULT_TANDA_STYLE)
        · the same TITLE twice in one night is flagged in the DJ queue    (player repeatWarnings)
        · with the room dancing, anything that could cut the sound asks   (ConfirmGate)
        · the equalizer presets and their values                          (CabinaBar EQ_PRESETS)
        · the highlight colours on offer                                  (Settings ACCENT_SWATCHES)
        · what each orchestra's card says                                 (server/orchestras.ts)
      The words on the controls are the app's own, from src/i18n.ts. The counts are from the
      project's own test library. */
(() => {
  'use strict'

  const el = (tag, props = {}, ...kids) => {
    const n = document.createElement(tag)
    for (const [k, v] of Object.entries(props)) {
      if (v == null || v === false) continue
      if (k === 'class') n.className = v
      else if (k === 'style') n.style.cssText = v
      else if (k === 'data') Object.assign(n.dataset, v)
      else if (k.startsWith('on')) n.addEventListener(k.slice(2), v)
      else n.setAttribute(k, v === true ? '' : v)
    }
    for (const kid of kids.flat()) if (kid != null && kid !== false) n.append(kid)
    return n
  }
  const mmss = s => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches

  /* The recordings: Juan D'Arienzo, 1935–1937, as the library lists them (title, genre, year,
     length in seconds). All twelve are instrumental. */
  const ORCH = { short: "D'Arienzo", name: "Juan D'Arienzo", initial: 'D', color: '#FF3B30' }
  const SONGS = [
    ['a', 'Nueve de Julio', 'tango', 1935, 186],
    ['b', 'El Flete', 'tango', 1936, 180],
    ['c', 'La Viruta', 'tango', 1936, 143],
    ['d', 'Don Juan', 'tango', 1936, 157],
    ['e', 'El Irresistible', 'tango', 1936, 150],
    ['f', 'El Choclo', 'tango', 1937, 155],
    ['g', 'Desde El Alma', 'vals', 1935, 187],
    ['h', 'Pabellón De Las Rosas', 'vals', 1935, 174],
    ['i', 'Valsecito Criollo', 'vals', 1937, 134],
    ['j', 'De Pura Cepa', 'milonga', 1935, 166],
    ['k', 'La Puñalada', 'milonga', 1937, 137],
    ['l', 'Milonga Vieja Milonga', 'milonga', 1937, 161],
  ].map(([id, title, genre, year, dur]) => ({ id, title, genre, year, dur }))
  const song = id => SONGS.find(s => s.id === id)
  const KIND_COLOR = { tango: 'var(--g-tango)', vals: 'var(--g-vals)', milonga: 'var(--g-milonga)', cortina: 'var(--g-cortina)' }
  /* the bracket colours the app offers when a tanda is customised (TandasPanel SWATCHES) */
  const SWATCHES = ['#F0AE4A', '#E2607A', '#7FB2F0', '#6FCF97', '#B79CF0', '#F2C94C', '#56CCF2', '#EB8C5A']

  /* ── 0 · the two versions of the page ───────────────────────────────────────────────────── */
  /* The page opens light by day and dark blue by night (the line in the page's head decides,
     before anything is drawn). This button lets the viewer choose; their choice is kept on
     their own device and is used from then on. */
  const themeBtn = document.getElementById('theme')
  if (themeBtn) {
    const root = document.documentElement
    const show = () => {
      const light = root.dataset.palette === 'light'
      themeBtn.setAttribute('aria-label', light ? 'Switch to the dark version' : 'Switch to the light version')
      themeBtn.title = light ? 'Dark version' : 'Light version'
      document.querySelector('meta[name="theme-color"]')?.setAttribute('content', light ? '#F1F3F4' : '#041225')
      root.style.colorScheme = light ? 'light' : 'dark'
    }
    themeBtn.addEventListener('click', () => {
      root.dataset.palette = root.dataset.palette === 'light' ? 'dark' : 'light'
      try { localStorage.setItem('palette', root.dataset.palette) } catch { /* a private window: the choice lasts for this visit */ }
      show()
    })
    show()
  }

  /* ── 1 · the night ──────────────────────────────────────────────────────────────────────── */
  /* Six tandas, as the library lists these recordings (title, year, length in seconds). The
     order is the usual one: two of tango, one of vals, two of tango, one of milonga. */
  const NIGHT = [
    { kind: 'tango', orch: "D'Arienzo", who: 'instrumental', songs: [['Nueve de Julio', 1935, 186], ['El Flete', 1936, 180], ['La Viruta', 1936, 143], ['El Choclo', 1937, 155]] },
    { kind: 'tango', orch: 'Di Sarli', who: 'Roberto Rufino', songs: [['Charlemos', 1941, 151], ['Cascabelito', 1941, 154], ['Tarareando', 1942, 145], ['Verdemar', 1943, 169]] },
    { kind: 'vals', orch: 'De Angelis', who: 'Carlos Dante y Julio Martel', songs: [['Soñar y Nada Más', 1944, 184], ['Pobre Flor', 1946, 158], ['Flores del Alma', 1947, 185]] },
    { kind: 'tango', orch: 'Troilo', who: 'Francisco Fiorentino', songs: [['Toda Mi Vida', 1941, 177], ['Tabernero', 1941, 198], ['Malena', 1942, 180], ['Gricel', 1942, 213]] },
    { kind: 'tango', orch: 'Pugliese', who: 'instrumental', songs: [['Recuerdo', 1944, 164], ['El Arranque', 1944, 187], ['Derecho Viejo', 1945, 133], ['La Yumba', 1946, 168]] },
    { kind: 'milonga', orch: 'Canaro', who: null, songs: [['Milonga Sentimental', 1933, 191, 'Ernesto Famá y Ángel Ramos'], ['Largá las Penas', 1935, 194, 'Roberto Maida'], ['Milonga Criolla', 1936, 184, 'Roberto Maida']] },
  ]
  const LOOP_SECS = 200 // how long the whole night takes to pass, left alone

  const night = document.getElementById('night'), box = document.getElementById('night-box'), nowBox = document.getElementById('now')
  if (night && box && nowBox) {
    // the segments of the night, in order: every song and every cortina
    const segs = []
    NIGHT.forEach((t, ti) => {
      t.songs.forEach(([title, year, , who], n) => segs.push({ type: 'song', ti, n, title, year, who: who ?? t.who }))
      segs.push({ type: 'cortina', ti })
    })

    // drawn twice, so the ribbon loops without a seam; copies[c][i] is segment i's element in copy c
    const copies = [0, 1].map(() => {
      const els = []
      let i = 0
      NIGHT.forEach(t => {
        const ys = t.songs.map(x => x[1])
        const bars = t.songs.map(([, , dur]) => { const b = el('i', { style: `width:${Math.round(dur / 2.6)}px` }); els[i++] = b; return b })
        night.append(el('div', { class: 'nt', style: `--c:${KIND_COLOR[t.kind]}` },
          el('b', { class: 'nt-name' }, `${t.orch} · ${t.kind} · ${Math.min(...ys)}–${Math.max(...ys)}`), bars))
        const c = el('div', { class: 'nc' }); els[i++] = c
        night.append(c)
      })
      return els
    })

    // the "now" readout hanging from the playhead
    const nowCap = el('span', { class: 'cap' }), nowTitle = el('span', { class: 'now-title' }), nowSub = el('span', { class: 'now-sub' })
    nowBox.append(nowCap, nowTitle, nowSub)

    let lefts = [], widths = [], W = 1, headX = 0
    const measure = () => {
      const t0 = night.getBoundingClientRect().left
      lefts = copies[0].map(e => e.getBoundingClientRect().left - t0)
      widths = copies[0].map(e => e.getBoundingClientRect().width)
      W = copies[1][0].getBoundingClientRect().left - copies[0][0].getBoundingClientRect().left
      headX = box.querySelector('.night-head').getBoundingClientRect().left - box.getBoundingClientRect().left
    }

    let offset = 0, shown = -1, shownLap = -1, held = null
    const paint = () => {
      night.style.transform = `translate3d(${-offset}px,0,0)`
      const x = offset + headX, lap = x >= W ? 1 : 0, xm = x - lap * W
      let cur = 0
      for (let i = 0; i < lefts.length; i++) { if (lefts[i] <= xm) cur = i; else break }
      const frac = Math.max(0, Math.min(1, (xm - lefts[cur]) / widths[cur]))
      const seg = segs[cur]
      if (cur !== shown || lap !== shownLap) {
        copies.forEach((els, c) => els.forEach((e, i) => {
          const played = c < lap || (c === lap && i < cur), on = c === lap && i === cur
          e.classList.toggle('played', played)
          e.classList.toggle('on', on)
          if (!on) e.style.removeProperty('--p')
        }))
        night.querySelectorAll('.nt.live').forEach(n => n.classList.remove('live'))
        if (seg.type === 'song') copies[lap][cur].parentElement.classList.add('live')
        const t = NIGHT[seg.ti]
        nowBox.style.setProperty('--c', seg.type === 'song' ? KIND_COLOR[t.kind] : KIND_COLOR.cortina)
        nowCap.textContent = seg.type === 'song' ? `Tanda ${seg.ti + 1} of ${NIGHT.length} · ${t.kind}` : 'cortina'
        nowTitle.textContent = seg.type === 'song' ? seg.title : 'The floor clears'
        nowSub.textContent = seg.type === 'song' ? `${t.orch} · ${seg.who} · ${seg.year}` : seg.ti + 1 < NIGHT.length ? `next: ${NIGHT[seg.ti + 1].orch}, ${NIGHT[seg.ti + 1].kind}` : 'the night is over'
        shown = cur; shownLap = lap
      }
      copies[lap][cur].style.setProperty('--p', `${frac * 100}%`)
    }

    // left alone it drifts; taken in hand it follows the hand
    let before = performance.now()
    const tick = t => {
      const dt = Math.min(100, t - before) / 1000
      before = t
      if (!held && !reduced) offset = (offset + dt * (W / LOOP_SECS)) % W
      paint()
      requestAnimationFrame(tick)
    }
    box.addEventListener('pointerdown', e => {
      held = { x: e.clientX, from: offset }
      box.setPointerCapture(e.pointerId)
      box.classList.add('held')
      document.getElementById('drag-hint')?.classList.add('used') // the hint has done its work
    })
    box.addEventListener('pointermove', e => { if (held) offset = (((held.from - (e.clientX - held.x)) % W) + W) % W })
    const letGo = () => { held = null; box.classList.remove('held') }
    box.addEventListener('pointerup', letGo)
    box.addEventListener('pointercancel', letGo)
    addEventListener('resize', () => { measure(); shown = -1 })
    // it opens a little way into the night's second song, so something is already playing
    const start = () => { measure(); offset = (((lefts[1] + widths[1] * 0.35 - headX) % W) + W) % W; requestAnimationFrame(tick) }
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(start); else start()
  }

  /* ── 2 · the graphics ───────────────────────────────────────────────────────────────────── */
  const O = {
    darienzo: { name: "Juan D'Arienzo", short: "D'Arienzo", ini: 'JD', color: '#FF3B30', years: '1935–1975', n: '1,026',
      tell: "Relentless driving beat that never yields — sharp piano fills, stabbing violins, everything angular and ON the pulse. If your feet start walking by themselves, it's D'Arienzo.",
      dancers: 'Everything is loud and clean, so you always know where the bar starts — recognizable phrases invite ochos and corridas, and the famous ending never ambushes anyone.' },
    disarli: { name: 'Carlos Di Sarli', short: 'Di Sarli', ini: 'CD', color: '#5AC8FA', years: '1928–1958', n: '396',
      tell: 'Elegant and spacious — singing violins over a piano that DRAGS into the beat (arrastre). No bandoneón solos, ever. A big, calm, midnight-blue sound.',
      dancers: 'The standard for learning the tango walk: a strong, slow beat with the ric-tic figures nearly gone, inviting long steps and elegant pauses.' },
    troilo: { name: 'Aníbal Troilo', short: 'Troilo', ini: 'AT', color: '#FFB340', years: '1938–1971', n: '365',
      tell: 'The orchestra breathes — phrasing that stretches and settles like conversation, the bandoneón at the heart, singers treated as instruments. Balanced exactly between rhythm and poetry.',
      dancers: "The era split is the whole game: the early-forties orchestra was among the golden age's most danced; by the late forties the writing grows too sophisticated for casual floors, and the fifties turn to concert music." },
    pugliese: { name: 'Osvaldo Pugliese', short: 'Pugliese', ini: 'OP', color: '#D70040', years: '1943–1995', n: '466',
      tell: 'La YUMBA — a heavy dragged accent, then space. Dramatic surges, silences, rubato that bends time itself. Dark, theatrical, dangerous.',
      dancers: 'Dance the tension-release: feel the pauses at phrase endings and the crescendo into the next phrase — his dramatic transitions come in contrast with strong marcato, not instead of it.' },
    calo: { short: 'Caló', ini: 'MC', color: '#B7A6FF', n: '89' },
    tanturi: { short: 'Tanturi', ini: 'RT', color: '#63D98C', n: '180' },
    dagostino: { short: "D'Agostino", ini: 'ÁD', color: '#7FD4C1', n: '163' },
    fresedo: { short: 'Fresedo', ini: 'OF', color: '#FFD9E8', n: '405' },
  }
  const ACCENTS = ['#F0AE4A', '#E8A0B4', '#E4705F', '#D9C48A', '#88CFA0', '#6FC7C9', '#8FB8EE', '#B9A0EA']
  const EQ = [
    ['Flat', [0, 0, 0, 0, 0, 0, 0, 0, 0, 0]],
    ['Warm shellac', [0, 1, 1, 0, 0, 0, -1, -2, -3, -4]],
    ['Tame violins', [0, 0, 0, 0, 0, -1, -2.5, -4, -3, -1]],
    ['Soften voice', [0, 0, 0, 0, -1, -2.5, -3, -2, 0, 0]],
    ['Bandoneón drive', [0, 2.5, 3, 1, 0, 0, 0, 0, 0, 0]],
    ['De-mud', [0, -1, -2, -3, -1.5, 0, 0, 0.5, 1, 0]],
    ['Bright', [0, 0, 0, 0, 0, 0, 1, 2, 3, 3]],
  ]
  const BANDS = ['31', '62', '125', '250', '500', '1k', '2k', '4k', '8k', '16k']

  const svgIcon = (paths, size = 14) => {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
    svg.setAttribute('viewBox', '0 0 14 14'); svg.setAttribute('width', size); svg.setAttribute('height', size); svg.setAttribute('aria-hidden', 'true')
    svg.innerHTML = paths
    return svg
  }
  const ICON = {
    play: '<path d="M3 1.5v11l9-5.5z" fill="currentColor"/>',
    pause: '<rect x="2.5" y="1.5" width="3.2" height="11" rx="1" fill="currentColor"/><rect x="8.3" y="1.5" width="3.2" height="11" rx="1" fill="currentColor"/>',
    lock: '<path d="M4.1 6.4V4.6a2.9 2.9 0 0 1 5.8 0v1.8" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/><rect x="2.4" y="6.4" width="9.2" height="6.6" rx="1.7" fill="currentColor"/>',
  }
  const lock = () => el('span', { class: 'lockmark', title: 'DJ Lock on' }, svgIcon(ICON.lock, 13))
  const badge = (o, text) => el('span', { class: 'obadge', style: `--o:${o.color}` }, text ?? o.short[0])
  const gcap = (text, cls = '') => el('span', { class: `gcap ${cls}` }, text)
  const ghead = (name, meta) => el('div', { class: 'ghead' }, el('span', { class: 'gname' }, name), meta && el('span', { class: 'gmeta' }, meta))
  const chip = (text, on, onclick) => el(onclick ? 'button' : 'span', { class: `chip${on ? ' on' : ''}`, type: onclick ? 'button' : null, onclick }, text)
  const songRow = (o, title, sub, right, extra) => el('div', { class: 'row' }, badge(o), el('span', { class: 'row-text' }, el('span', { class: 'row-title' }, title), el('span', { class: 'row-sub' }, sub)), extra, right && el('span', { class: 'row-dur' }, right))
  const kindOf = songs => { const k = new Set(songs.map(x => x.genre)); return k.size === 1 ? [...k][0] : null }
  const nameOf = (songs, kind) => { const ys = songs.map(x => x.year); return [songs.length ? "D'Arienzo" : '', kind ?? '', !ys.length ? '' : Math.min(...ys) === Math.max(...ys) ? String(ys[0]) : `${Math.min(...ys)}–${Math.max(...ys)}`].filter(Boolean).join(' · ') }
  const sum = songs => songs.reduce((n, x) => n + x.dur, 0)
  const tandaCard = (songs, { color, label, note, foot } = {}) => {
    const kind = kindOf(songs)
    return el('div', { class: 'tanda', style: `--c:${color ?? (kind ? KIND_COLOR[kind] : 'var(--t3)')}` },
      el('span', { class: 'bk' }),
      el('div', { class: 'tanda-head' }, el('span', { class: 'tanda-name' }, nameOf(songs, kind) || 'New tanda'), el('span', { class: 'tanda-meta' }, `${kind ?? 'mixed'} · ${songs.length} · ${mmss(sum(songs))}`)),
      label && el('span', { class: 'tlabel' }, label),
      el('div', { class: 'tanda-rows' }, songs.map((x, i) => el('div', { class: 'trow' }, el('span', { class: 'trow-n' }, String(i + 1)), el('span', { class: 'trow-title' }, x.title), el('span', { class: 'trow-year' }, String(x.year)), el('span', { class: 'trow-dur' }, mmss(x.dur))))),
      note && el('p', { class: 'tnote' }, note), foot)
  }
  const D = O.darienzo
  const tangos = SONGS.filter(x => x.genre === 'tango')

  const G = {
    /* ── Archive ── */
    import: b => b.append(ghead('Archive', 'Import'), el('div', { class: 'gbody' },
      el('p', { class: 'gtitle' }, 'Here is what I found'),
      el('div', { class: 'stats' }, [['6,513', 'tracks'], ['5,084', 'with an orchestra'], ['178', 'could not be named']].map(([n, t]) => el('div', {}, el('b', {}, n), el('span', {}, t)))),
      el('div', { class: 'dest' }, [['To the Tango Library', '5,262', 'var(--g-tango)'], ['To the Cortinas Library', '1,195', 'var(--g-cortina)'], ['Quarantine', '56', 'var(--t3)']].map(([t, n, c]) => el('div', { style: `--c:${c}` }, el('i'), el('span', {}, t), el('b', {}, n)))))),
    nontango: b => {
      const opts = [['Send it to the Cortinas Library', 'Recommended. Non-tango music is what you play between tandas.'], ['Leave it out', 'Only tango comes in. You can import the rest later.'], ['Decide genre by genre', 'See every genre word your files use, and choose for each one.']]
      let on = 0
      const draw = () => b.replaceChildren(ghead('Archive', 'Import'), el('div', { class: 'gbody' }, el('p', { class: 'gtitle' }, 'What should happen to music that isn’t tango?'),
        opts.map(([t, sub], i) => el('button', { class: `opt${i === on ? ' on' : ''}`, type: 'button', 'aria-pressed': String(i === on), onclick: () => { on = i; draw() } }, el('b', {}, t), el('span', {}, sub)))))
      draw()
    },
    quarantine: b => {
      let moved = false
      const draw = () => b.replaceChildren(ghead('Archive', 'Quarantine'), el('div', { class: 'gbody' },
        moved
          ? [el('p', { class: 'toast' }, 'Moved 3 tracks by Jimmy Lunceford to the Cortinas Library.'), el('p', { class: 'toast quiet' }, 'Remembered for Jimmy Lunceford: future imports will follow it.'), chip('Undo', false, () => { moved = false; draw() })]
          : [el('p', { class: 'ghint' }, '3 tracks are waiting. Nothing in their tags says tango, and the program does not know the artist.'),
            el('div', { class: 'qcard' }, el('div', { class: 'row-text' }, el('span', { class: 'row-title' }, 'Jimmy Lunceford'), el('span', { class: 'row-sub' }, '3 tracks')),
              el('div', { class: 'chiprow' }, chip('Tango Library', false, () => {}), chip('Cortinas', true, () => { moved = true; draw() }), chip('Not sure yet', false, () => {})))]))
      draw()
    },
    quick: b => b.append(ghead('Archive', 'Quick import'), el('div', { class: 'gbody' },
      el('div', { class: 'dropzone' }, el('span', {}, 'Drop audio files here'), el('span', { class: 'gmeta' }, 'or'), chip('Choose files')),
      gcap('Recent imports'), songRow(D, 'El Flete', "D'Arienzo · instrumental · 1936", null, el('span', { class: 'tag' }, 'Now in the Tango Library')))),

    /* ── Tango Library ── */
    orchestras: b => b.append(ghead('Tango Library', 'Orchestras'), el('div', { class: 'gbody tight' },
      gcap('The Big Four'), ['darienzo', 'disarli', 'troilo', 'pugliese'].map(k => el('div', { class: 'orow' }, badge(O[k], O[k].ini), el('span', {}, O[k].short), el('b', {}, O[k].n))),
      gcap('Essential'), ['calo', 'tanturi', 'dagostino', 'fresedo'].map(k => el('div', { class: 'orow' }, badge(O[k], O[k].ini), el('span', {}, O[k].short), el('b', {}, O[k].n))))),
    orchpage: b => b.append(el('div', { class: 'ohead' }, badge(D), el('span', { class: 'oname' }, D.name), el('span', { class: 'gmeta' }, D.years)),
      el('div', { class: 'tabs' }, chip('Discography', true), chip('Tandas')),
      el('div', { class: 'gbody tight' }, tangos.slice(0, 4).map(x => songRow(D, x.title, `instrumental · ${x.year}`, mmss(x.dur), el('span', { class: 'row-kind', style: `--c:${KIND_COLOR[x.genre]}` }, x.genre))))),
    inspector: b => {
      let on = 'darienzo'
      const draw = () => {
        const o = O[on]
        b.replaceChildren(ghead('Inspector'), el('div', { class: 'gbody' },
          el('div', { class: 'pick', role: 'group', 'aria-label': 'Orchestra' }, ['darienzo', 'disarli', 'troilo', 'pugliese'].map(k => el('button', { class: `pickb${k === on ? ' on' : ''}`, type: 'button', 'aria-pressed': String(k === on), style: `--o:${O[k].color}`, onclick: () => { on = k; draw() } }, O[k].ini, el('span', {}, O[k].short)))),
          el('p', { class: 'oname' }, o.name, el('span', { class: 'gmeta' }, ` ${o.years}`)),
          gcap('What to listen for', 'acc'), el('p', { class: 'prose' }, o.tell),
          gcap('For dancers', 'acc'), el('p', { class: 'prose' }, o.dancers)))
      }
      draw()
    },
    trackinfo: b => b.append(ghead('Track info'), el('div', { class: 'gbody' },
      el('dl', { class: 'fields' }, [['Title', 'El Flete'], ['Orchestra', "Juan D'Arienzo"], ['Singer', 'instrumental'], ['Year', '1936', true], ['Genre', 'tango']].flatMap(([k, v, ed]) => [el('dt', {}, k), el('dd', {}, v, ed && el('span', { class: 'tag acc' }, 'edited'))])),
      el('p', { class: 'ghint' }, 'Click any field to edit. Changes never touch the file.'), chip('Reset to file defaults'))),

    /* ── Tandas ── */
    creation: b => b.append(el('div', { class: 'cmode' }, el('span', { class: 'gcap acc' }, 'Creation mode'), el('span', { class: 'gmeta' }, 'Drag songs into a tanda. Drag a bracket into the queue.')),
      el('div', { class: 'cols' },
        el('div', {}, tangos.slice(0, 4).map(x => songRow(D, x.title, `instrumental · ${x.year}`))),
        el('div', {}, el('div', { class: 'dropnew' }, 'Drop here to create a new tanda'), tandaCard(tangos.slice(0, 2)))),
      el('span', { class: 'ghost at-creation' }, tangos[2].title)),
    names: b => {
      const pool = [...tangos.slice(0, 4), SONGS.find(x => x.genre === 'vals'), SONGS.find(x => x.genre === 'milonga')]
      const inTanda = new Set(pool.slice(0, 4).map(x => x.id))
      const draw = () => b.replaceChildren(el('div', { class: 'gbody' }, tandaCard(pool.filter(x => inTanda.has(x.id))),
        el('div', { class: 'chiprow' }, pool.map(x => el('button', { class: `chip${inTanda.has(x.id) ? ' on' : ''}`, type: 'button', 'aria-pressed': String(inTanda.has(x.id)), onclick: () => { inTanda.has(x.id) ? inTanda.delete(x.id) : inTanda.add(x.id); draw() } }, x.title, el('i', { style: `--c:${KIND_COLOR[x.genre]}` }))))))
      draw()
    },
    yours: b => {
      let color = null
      const draw = () => b.replaceChildren(el('div', { class: 'gbody' }, tandaCard(tangos.slice(0, 4), { color, label: 'opening', note: 'Works right after the first cortina.',
        foot: el('div', { class: 'tanda-foot' }, el('span', { class: 'swatches', role: 'group', 'aria-label': 'Bracket colour' },
          el('button', { class: `sw auto${color ? '' : ' on'}`, type: 'button', title: 'Auto', 'aria-label': 'Bracket colour: auto', onclick: () => { color = null; draw() } }),
          SWATCHES.map(hex => el('button', { class: `sw${color === hex ? ' on' : ''}`, type: 'button', style: `--s:${hex}`, title: hex, 'aria-label': `Bracket colour ${hex}`, onclick: () => { color = hex; draw() } })))) })))
      draw()
    },
    block: b => {
      const group = (songs, kind) => el('div', { class: 'qgroup', style: `--c:${KIND_COLOR[kind]}` }, el('span', { class: 'bk' }), songs.map(x => el('div', { class: 'qrow' }, badge(D), el('span', { class: 'row-text' }, el('span', { class: 'row-title' }, x.title), el('span', { class: 'row-sub' }, `D'Arienzo · instrumental · ${x.year}`)), el('span', { class: 'row-dur' }, mmss(x.dur)))))
      const milongas = SONGS.filter(x => x.genre === 'milonga')
      b.append(ghead('Queue', 'DJ'), el('div', { class: 'gbody tight dj' }, group(tangos.slice(0, 2), 'tango'), el('div', { class: 'qline' }), group(SONGS.filter(x => x.genre === 'vals').slice(0, 2), 'vals')),
        el('span', { class: 'ghost at-block', style: `--c:${KIND_COLOR.milonga}` }, el('span', { class: 'bk' }), `${nameOf(milongas, 'milonga')} · ${milongas.length}`))
    },

    /* ── Cortinas ── */
    lab: b => {
      const TOTAL = 180, N = 110
      let a = 0.22, z = 0.44, held = null
      // a drawn waveform, not a recording: a slow swell with a rougher surface on top
      const h = i => { const t = i / N; return 0.22 + 0.5 * Math.abs(Math.sin(t * 9.4) * Math.cos(t * 3.1)) + 0.26 * Math.abs(Math.sin(i * 12.9898) * 43758.5453 % 1) }
      const bars = Array.from({ length: N }, (_, i) => el('i', { style: `height:${Math.round(Math.min(1, h(i)) * 100)}%` }))
      const hin = el('span', { class: 'lab-h in', title: 'In' }), hout = el('span', { class: 'lab-h out', title: 'Out' }), fin = el('span', { class: 'lab-f in' }), fout = el('span', { class: 'lab-f out' })
      const wave = el('div', { class: 'wave' }, el('div', { class: 'wave-bars' }, bars), fin, fout, hin, hout)
      const rIn = el('b'), rOut = el('b'), rPlays = el('b')
      const paint = () => {
        bars.forEach((bar, i) => bar.classList.toggle('out', i / N < a || i / N > z))
        hin.style.left = `${a * 100}%`; hout.style.left = `${z * 100}%`
        fin.style.left = `${a * 100}%`; fin.style.width = `${Math.min(0.03, (z - a) / 3) * 100}%`
        fout.style.left = `${(z - Math.min(0.06, (z - a) / 3)) * 100}%`; fout.style.width = `${Math.min(0.06, (z - a) / 3) * 100}%`
        rIn.textContent = mmss(a * TOTAL); rOut.textContent = mmss(z * TOTAL); rPlays.textContent = mmss((z - a) * TOTAL)
      }
      const grab = which => e => { held = which; e.currentTarget.setPointerCapture(e.pointerId); e.preventDefault() }
      const move = e => {
        if (!held) return
        const r = wave.getBoundingClientRect(), x = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width))
        if (held === 'in') a = Math.min(x, z - 0.06); else z = Math.max(x, a + 0.06)
        paint()
      }
      for (const [node, which] of [[hin, 'in'], [hout, 'out']]) { node.addEventListener('pointerdown', grab(which)); node.addEventListener('pointermove', move); node.addEventListener('pointerup', () => { held = null }); node.addEventListener('pointercancel', () => { held = null }) }
      b.append(ghead('Cortinas Lab', 'Bracket: trim · Tab: fade'), el('div', { class: 'gbody' }, wave,
        el('div', { class: 'readout' }, el('span', {}, 'In ', rIn), el('span', {}, 'Out ', rOut), el('span', { class: 'acc' }, 'Plays ', rPlays), el('span', {}, 'Fade in'), el('span', {}, 'Fade out'), chip('Loop cut'), chip('Reset to default'))))
      paint()
    },
    cortlib: b => b.append(ghead('Cortinas Library', '1,195 tracks'), el('div', { class: 'tabs' }, chip('Artists'), chip('Albums'), chip('Songs', true)),
      el('div', { class: 'gbody tight' },
        el('div', { class: 'row plain' }, el('span', { class: 'row-text' }, el('span', { class: 'row-title' }, 'Why Do Fools Fall In Love?'), el('span', { class: 'row-sub' }, 'Frankie Lymon + The Teenagers')), el('span', { class: 'tag cort' }, 'Cortina cut'), el('span', { class: 'row-dur' }, '0:38')),
        el('div', { class: 'row plain' }, el('span', { class: 'row-text' }, el('span', { class: 'row-title' }, "'Tain't What You Do"), el('span', { class: 'row-sub' }, 'Jimmy Lunceford')), el('span', { class: 'row-dur' }, '3:02')))),
    cue: b => b.append(el('div', { class: 'gbody lanes' },
      el('div', { class: 'lane' }, gcap('Main out'), el('span', { class: 'gmeta' }, 'Plays in the room'), songRow(O.troilo, 'Malena', 'Troilo · Francisco Fiorentino · 1942', '3:00')),
      el('div', { class: 'lane cue' }, gcap('Cue', 'cort'), el('span', { class: 'gmeta' }, 'Plays in your Cue'), el('div', { class: 'wave mini' }, el('div', { class: 'wave-bars' }, Array.from({ length: 44 }, (_, i) => el('i', { class: i < 9 || i > 30 ? 'out' : '', style: `height:${30 + Math.round(Math.abs(Math.sin(i * 1.7) * Math.cos(i * 0.6)) * 70)}%` }))))))),

    /* ── Queue ── */
    modes: b => {
      let dj = true
      const items = [['tango', O.darienzo, tangos.slice(0, 3).map(x => [x.title, `D'Arienzo · instrumental · ${x.year}`, mmss(x.dur)])], ['cortina'], ['tango', O.disarli, [['Charlemos', 'Di Sarli · Roberto Rufino · 1941', '2:31'], ['Cascabelito', 'Di Sarli · Roberto Rufino · 1941', '2:34'], ['Verdemar', 'Di Sarli · Roberto Rufino · 1943', '2:49']]]]
      const cortina = () => el('div', { class: 'qcort' }, el('span', { class: 'row-text' }, el('span', { class: 'row-title' }, 'Why Do Fools Fall In Love?'), el('span', { class: 'row-sub' }, 'Frankie Lymon + The Teenagers')), el('span', { class: 'tag cort' }, 'Cortina'), el('span', { class: 'row-dur' }, '0:38'))
      const draw = () => {
        let n = 0
        b.replaceChildren(ghead('Queue', '7 tracks · 17m'),
          el('div', { class: 'qbar' }, el('span', { class: 'seg', role: 'group', 'aria-label': 'Queue mode' },
            el('button', { class: `segb${dj ? '' : ' on'}`, type: 'button', 'aria-pressed': String(!dj), onclick: () => { dj = false; draw() } }, 'Listening'),
            el('button', { class: `segb${dj ? ' on' : ''}`, type: 'button', 'aria-pressed': String(dj), onclick: () => { dj = true; draw() } }, 'DJ')),
            dj && lock(), dj && el('span', { class: 'qlegend' }, ['tango', 'vals', 'milonga', 'cortina'].map(k => el('span', { style: `--c:${KIND_COLOR[k]}` }, k[0].toUpperCase(), el('i'))))),
          el('div', { class: `gbody tight two${dj ? ' dj' : ''}` }, items.map(([kind, o, rows]) => kind === 'cortina' ? (n++, cortina())
            : el('div', { class: 'qgroup', style: `--c:${KIND_COLOR[kind]}` }, dj && el('span', { class: 'bk' }), rows.map(([t, sub, d]) => { n++; return el('div', { class: `qrow${n === 1 ? ' cur' : ''}` }, el('span', { class: 'qn' }, n === 1 ? svgIcon(ICON.play, 10) : String(n)), badge(o, o === O.disarli ? 'DS' : 'D'), el('span', { class: 'row-text' }, el('span', { class: 'row-title' }, t), el('span', { class: 'row-sub' }, sub)), el('span', { class: 'row-dur' }, d)) })))))
      }
      draw()
    },
    repeat: b => b.append(ghead('Queue', 'DJ'), el('div', { class: 'gbody tight dj' },
      el('div', { class: 'qgroup', style: `--c:${KIND_COLOR.tango}` }, el('span', { class: 'bk' }),
        el('div', { class: 'qrow' }, el('span', { class: 'qn' }, '1'), badge(D), el('span', { class: 'row-text' }, el('span', { class: 'row-title' }, 'El Choclo'), el('span', { class: 'row-sub' }, "D'Arienzo · instrumental · 1937")), el('span', { class: 'row-dur' }, '2:35'))),
      el('p', { class: 'gap-dots' }, 'later the same night'),
      el('div', { class: 'qgroup', style: `--c:${KIND_COLOR.tango}` }, el('span', { class: 'bk' }),
        el('div', { class: 'qrow' }, el('span', { class: 'qn' }, '14'), badge(O.disarli, 'DS'), el('span', { class: 'row-text' }, el('span', { class: 'row-title' }, 'El Choclo'), el('span', { class: 'row-sub with-tag' }, el('span', { class: 'sub-t' }, 'Di Sarli · instrumental · 1954'), el('span', { class: 'rep' }, 'Already tonight'))), el('span', { class: 'row-dur' }, '2:51'))),
      el('p', { class: 'ghint' }, 'Already played tonight — first at #1.'))),
    clock: b => {
      const at = el('b', { class: 'bigtime' })
      const tick = () => { at.textContent = new Date(Date.now() + 43 * 60000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) }
      tick(); setInterval(tick, 20000)
      b.append(ghead('Queue', '16 tracks · 43m'), el('div', { class: 'gbody center' }, gcap('Ends at', 'acc'), at, el('span', { class: 'gmeta' }, 'if you press play now'), chip('Stop after each')))
    },
    lock: b => {
      let playing = true, ask = false
      const draw = () => {
        b.replaceChildren(ghead('Deck', 'DJ'), el('div', { class: 'gbody center' },
          el('span', { class: 'deck-title' }, 'Gricel'), el('span', { class: 'row-sub' }, 'Troilo · Francisco Fiorentino · 1942'),
          el('div', { class: 'deck-ctl' }, lock(), el('button', { class: 'play', type: 'button', 'aria-label': playing ? 'Pause' : 'Play', onclick: () => { if (playing) ask = true; else playing = true; draw() } }, svgIcon(playing ? ICON.pause : ICON.play, 16))),
          el('div', { class: 'seekline' }, el('i', { style: 'width:38%' })), el('span', { class: 'gmeta' }, playing ? 'Seeking is locked in DJ mode' : 'Paused')))
        if (ask) b.append(el('div', { class: 'gate', role: 'alertdialog', 'aria-label': 'Are you sure you want to pause the music?' }, el('div', { class: 'gate-in' }, gcap('Live — protected', 'live'), el('p', {}, 'Are you sure you want to pause the music?'),
          el('div', { class: 'gate-acts' }, chip('Cancel', false, () => { ask = false; draw() }), chip('Continue', true, () => { ask = false; playing = false; draw() })))))
      }
      draw()
    },

    /* ── Deck ── */
    normalize: b => {
      let on = false
      const levels = [34, 58, 92, 46, 78, 40]
      const bars = levels.map(v => el('i', { style: `height:${v}%` }))
      const sw = el('button', { class: 'chip', type: 'button', onclick: () => { on = !on; paint() } }, 'Normalize')
      const note = el('span', { class: 'gmeta' })
      const paint = () => { bars.forEach((bar, i) => { bar.style.height = `${on ? 64 : levels[i]}%` }); sw.classList.toggle('on', on); sw.setAttribute('aria-pressed', String(on)); note.textContent = on ? 'Six songs, one level' : 'Six songs, as their files are' }
      b.append(ghead('Deck'), el('div', { class: 'gbody' }, el('div', { class: 'levels' }, el('span', { class: 'ceiling' }, 'limiter'), bars), el('div', { class: 'chiprow' }, sw, note)))
      paint()
    },
    gap: b => {
      let secs = 3
      const tail = dir => el('div', { class: `tail ${dir}` }, Array.from({ length: 9 }, (_, i) => el('i', { style: `height:${[88, 70, 82, 54, 60, 36, 24, 12, 6][dir === 'a' ? i : 8 - i]}%` })), el('span', { class: 'hatch', title: 'Silence in the file, left out' }))
      const gapEl = el('div', { class: 'gapspace' }), out = el('b')
      const range = el('input', { type: 'range', min: '1', max: '5', step: '1', value: '3', class: 'rangy', 'aria-label': 'Pause between songs, in seconds' })
      const paint = () => { gapEl.style.width = `calc(${secs} * var(--unit))`; gapEl.textContent = `${secs} s`; out.textContent = `${secs} s` }
      range.addEventListener('input', () => { secs = +range.value; paint() })
      b.append(ghead('Deck setup'), el('div', { class: 'gbody' }, el('div', { class: 'gaprow' }, tail('a'), gapEl, tail('b')),
        el('p', { class: 'ghint' }, 'The hatched part is silence in the file. It is measured and left out.'),
        el('div', { class: 'ctl' }, el('span', {}, 'Pause between songs'), range, out)))
      paint()
    },
    eq: b => {
      let on = 0
      const knobs = BANDS.map(f => { const k = el('i'); return [el('div', { class: 'band' }, el('div', { class: 'track' }, k), el('span', {}, f)), k] })
      const chips = EQ.map(([name], i) => el('button', { class: 'chip', type: 'button', onclick: () => { on = i; paint() } }, name))
      const paint = () => { knobs.forEach(([, k], i) => { k.style.bottom = `${50 + (EQ[on][1][i] / 8) * 50}%` }); chips.forEach((c, i) => { c.classList.toggle('on', i === on); c.setAttribute('aria-pressed', String(i === on)) }) }
      b.append(ghead('Equalizer'), el('div', { class: 'gbody' }, el('div', { class: 'eq' }, el('div', { class: 'scale' }, ['+8', '+4', '0', '-4', '-8'].map(t => el('span', {}, t))), knobs.map(([band]) => band)), el('div', { class: 'chiprow' }, chips)))
      paint()
    },
    outputs: b => {
      let on = false
      const draw = () => b.replaceChildren(ghead('Deck setup', 'Output'), el('div', { class: 'gbody' },
        el('dl', { class: 'fields' }, el('dt', {}, 'Main out'), el('dd', {}, 'USB audio interface'), el('dt', {}, 'Cue'), el('dd', {}, 'Headphones')),
        el('div', { class: 'ctl' }, el('span', {}, 'Exclusive output'), el('button', { class: `switch${on ? ' on' : ''}`, type: 'button', role: 'switch', 'aria-checked': String(on), 'aria-label': 'Exclusive output', onclick: () => { on = !on; draw() } }, el('i'))),
        el('p', { class: on ? 'toast' : 'ghint' }, on ? 'Exclusive: USB audio interface. Everything else now plays through MacBook Pro Speakers.' : 'This app takes the output for itself. Notifications, alert sounds and other apps move to another output while it is on.')))
      draw()
    },
    volume: b => {
      const range = el('input', { type: 'range', min: '0', max: '118', step: '1', value: '80', class: 'rangy vol', 'aria-label': 'Volume' })
      const out = el('b'), note = el('p', { class: 'ghint' })
      const paint = () => { const v = +range.value; out.textContent = v <= 100 ? `${v}%` : `+${((v - 100) / 3).toFixed(1)} dB`; note.textContent = v > 100 ? 'Extra loudness, kept under the ceiling by the limiter' : v === 80 ? 'A working level, with room to spare' : ' '; range.style.setProperty('--v', `${(v / 118) * 100}%`) }
      range.addEventListener('input', paint)
      b.append(ghead('Deck'), el('div', { class: 'gbody' }, el('div', { class: 'ctl' }, el('span', {}, 'Vol'), el('div', { class: 'fader' }, range, el('div', { class: 'marks' }, el('span', { style: 'left:67.8%' }, '80'), el('span', { style: 'left:84.7%' }, '100'), el('span', { style: 'left:100%', class: 'hot' }, '+6 dB'))), out), note))
      paint()
    },

    /* ── Your workspace ── */
    panels: b => b.append(el('div', { class: 'gbody cols wire' },
      el('div', {}, gcap('Layouts'), el('span', { class: 'witem on' }, 'Tango Library'), el('span', { class: 'witem' }, 'Archive'), el('span', { class: 'witem quiet' }, '+ Save current layout…')),
      el('div', { class: 'wpanel' }, el('span', { class: 'wname' }, 'Tango Library', el('i', { class: 'caret' })), el('div', { class: 'wmenu' }, gcap('Panel type'), ['Tango Library', 'Cortinas Library', 'Queue', 'Inspector', 'Archive'].map((t, i) => el('span', { class: `witem${i === 0 ? ' on' : ''}` }, t)))))),
    scale: b => {
      const mini = el('div', { class: 'scaled' }, ghead('Tango Library'), tangos.slice(0, 2).map(x => songRow(D, x.title, `instrumental · ${x.year}`, mmss(x.dur))))
      const range = el('input', { type: 'range', min: '100', max: '150', step: '5', value: '115', class: 'rangy', 'aria-label': 'Workspace scale, in percent' }), out = el('b')
      const paint = () => { mini.style.transform = `scale(${range.value / 115})`; out.textContent = `${range.value}%` }
      range.addEventListener('input', paint)
      b.append(el('div', { class: 'gbody' }, el('div', { class: 'scalebox' }, mini), el('div', { class: 'ctl' }, el('span', {}, 'Workspace scale'), range, out)))
      paint()
    },
    accent: b => {
      let on = ACCENTS[0]
      const draw = () => { b.style.setProperty('--am', on); b.replaceChildren(ghead('Settings', 'Appearance'), el('div', { class: 'gbody' },
        el('div', { class: 'accprev' }, el('span', { class: 'accrow' }, el('i'), 'Tango Library'), chip('tango', true), el('span', { class: 'play small' }, svgIcon(ICON.play, 12))),
        el('div', { class: 'ctl' }, el('span', {}, 'Highlight colour'), el('span', { class: 'swatches big', role: 'group', 'aria-label': 'Highlight colour' }, ACCENTS.map(hex => el('button', { class: `sw${hex === on ? ' on' : ''}`, type: 'button', style: `--s:${hex}`, title: hex, 'aria-label': `Highlight colour ${hex}`, onclick: () => { on = hex; draw() } })))))) }
      draw()
    },
    lang: b => {
      let es = false
      const words = [['Tango Library', 'Discoteca de Tango'], ['Cortinas Library', 'Discoteca de Cortinas'], ['Queue', 'Cola'], ['Archive', 'El Archivo'], ['Settings', 'Ajustes']]
      const draw = () => b.replaceChildren(el('div', { class: 'gbody' },
        el('span', { class: 'seg', role: 'group', 'aria-label': 'Language' }, el('button', { class: `segb${es ? '' : ' on'}`, type: 'button', 'aria-pressed': String(!es), onclick: () => { es = false; draw() } }, 'English'), el('button', { class: `segb${es ? ' on' : ''}`, type: 'button', 'aria-pressed': String(es), onclick: () => { es = true; draw() } }, 'Español')),
        el('div', { class: 'wordlist' }, words.map(w => el('span', { class: 'witem' }, w[es ? 1 : 0]))),
        el('p', { class: 'ghint' }, 'tanda · cortina · milonga · vals')))
      draw()
    },
  }
  for (const box of document.querySelectorAll('.gfx[data-g]')) { const draw = G[box.dataset.g]; if (draw) draw(box) }

  /* ── 3 · the bar knows which page this is, and whether someone is signed in ── */
  try {
    const acct = document.getElementById('bar-account'), join = document.getElementById('bar-join')
    if (acct && (window.__SAMPLE__ ? sessionStorage : localStorage).getItem('tangoteca.signedin') === '1') { acct.textContent = 'Your account'; acct.setAttribute('href', 'account.html'); if (join) join.hidden = true }
  } catch { /* a private window: the bar stays as it is */ }
  const here = location.pathname.split('/').pop() || 'index.html'
  for (const a of document.querySelectorAll('.nav a')) if (a.getAttribute('href') === here) a.setAttribute('aria-current', 'page')

  /* ── 4 · the tour: seven screens, one for each workspace, standing in depth.
     Each screen is the whole window of the program, drawn at one fixed size (1180 × 740) and
     scaled to fit, the way a picture of a window would be. Inside it the workspace on show is
     lit and given more room; the rest of the program is there, dimmed. It moves only when the
     visitor moves it. ── */
  const WIN_W = 1180
  const tour = document.querySelector('.tour')
  if (tour) {
    // the parts every window shares
    const side = active => el('div', { class: 'wside' },
      el('span', { class: 'wbrand' }, el('i'), 'La Tangoteca'),
      gcap('Layouts'), el('span', { class: `witem${active === 'library' ? ' on' : ''}` }, 'Tango Library'), el('span', { class: `witem${active === 'archive' ? ' on' : ''}` }, 'Archive'),
      gcap('The Big Four'), ['darienzo', 'disarli', 'troilo', 'pugliese'].map(k => el('span', { class: 'wo' }, badge(O[k], O[k].ini), O[k].short)),
      gcap('Essential'), ['calo', 'tanturi', 'dagostino', 'fresedo'].map(k => el('span', { class: 'wo' }, badge(O[k], O[k].ini), O[k].short)),
      el('span', { class: 'wgrow' }), el('span', { class: 'witem' }, 'Feedback'), el('span', { class: `witem${active === 'settings' ? ' on' : ''}` }, 'Settings'))
    const pane = (g, focus, cls = '') => { const box = el('div', { class: `wpane gfx${focus ? ' focus' : ''} ${cls}`, data: { g } }); G[g](box); return box }
    const deckPane = focus => {
      const box = el('div', { class: `wpane gfx${focus ? ' focus' : ''}` })
      box.append(ghead('Deck', 'DJ'), el('div', { class: 'gbody' },
        el('div', { class: 'nowline' }, badge(O.troilo, 'T'), el('span', { class: 'row-text' }, el('span', { class: 'row-title' }, 'Gricel'), el('span', { class: 'row-sub' }, 'Troilo · Francisco Fiorentino · 1942')), lock(), el('span', { class: 'play small' }, svgIcon(ICON.pause, 12))),
        el('div', { class: 'seekline wide' }, el('i', { style: 'width:38%' })),
        el('div', { class: 'chiprow' }, chip('Normalize', true), chip('Equalizer'), el('span', { class: 'gmeta' }, 'Vol 80%'))))
      return box
    }
    const main = (cls, ...kids) => el('div', { class: `wmain ${cls}` }, kids)
    const right = (...kids) => el('div', { class: 'wright' }, kids)
    const WIN = {
      archive: () => ['', side('archive'), main('cols2', pane('import', true), main('rows2', pane('nontango', true), pane('quarantine', true))), right(pane('modes', false), deckPane(false))],
      library: () => ['', side('library'), main('cols2', pane('orchpage', true), pane('inspector', true)), right(pane('modes', false), deckPane(false))],
      tandas: () => ['', side('library'), main('rows2', pane('creation', true), main('cols2', pane('names', true), pane('yours', true))), right(pane('modes', false), deckPane(false))],
      cortinas: () => ['', side('library'), main('rows2', pane('cortlib', true), pane('lab', true)), right(pane('modes', false), deckPane(false))],
      queue: () => ['wide-right', side('library'), main('', pane('orchpage', false)), right(pane('modes', true), deckPane(false))],
      deck: () => ['wide-right', side('library'), main('', pane('orchpage', false)), el('div', { class: 'wright deckfirst' }, pane('eq', true), main('cols2', pane('normalize', true), pane('volume', true)))],
      yours: () => ['', side('settings'), main('rows2', main('cols2', pane('accent', true), pane('scale', true)), main('cols2', pane('panels', true), pane('lang', true))), right(pane('modes', false), deckPane(false))],
    }
    const texts = [...tour.querySelectorAll('.slide-text')], screens = [...tour.querySelectorAll('.screen')], links = [...tour.querySelectorAll('.tour-links a')], tabs = [...tour.querySelectorAll('.tour-tabs [role="tab"]')]
    for (const scr of screens) {
      const [cls, ...parts] = WIN[scr.dataset.space]()
      scr.append(el('div', { class: 'win' }, el('div', { class: 'screen-bar' }, el('i'), el('i'), el('i'), el('span', {}, 'La Tangoteca')), el('div', { class: `win-body ${cls}` }, parts)))
    }
    const fit = () => { for (const scr of screens) scr.style.setProperty('--k', String(scr.clientWidth / WIN_W)) }
    let cur = 0
    const show = (i, focus) => {
      cur = (i + screens.length) % screens.length
      // a ring: each screen's place is its shortest way round from the one on show, so the last
      // and the first are neighbours. A screen that has to cross to the other side does it while
      // it is out of sight.
      const n = screens.length, half = Math.floor(n / 2)
      screens.forEach((scr, k) => {
        const off = ((k - cur + n + half) % n) - half
        scr.style.setProperty('--o', String(off))
        scr.style.setProperty('--r', String(Math.max(-1, Math.min(1, off))))
        scr.style.setProperty('--a', String(Math.abs(off)))
        scr.classList.toggle('on', off === 0)
        scr.classList.toggle('near', Math.abs(off) === 1)
        scr.classList.toggle('far', Math.abs(off) > 1)
        scr.inert = off !== 0
      })
      texts.forEach((t, k) => t.classList.toggle('on', k === cur))
      links.forEach((l, k) => { l.classList.toggle('on', k === cur); l.tabIndex = k === cur ? 0 : -1 })
      tabs.forEach((t, k) => { t.setAttribute('aria-selected', String(k === cur)); t.tabIndex = k === cur ? 0 : -1 })
      if (focus) tabs[cur].focus()
      const strip = tabs[cur].parentElement
      strip.scrollTo({ left: tabs[cur].offsetLeft - strip.clientWidth / 2 + tabs[cur].clientWidth / 2, behavior: reduced ? 'auto' : 'smooth' })
    }
    tabs.forEach((t, k) => t.addEventListener('click', () => show(k)))
    tour.querySelector('.tour-tabs').addEventListener('keydown', e => {
      if (e.key === 'ArrowRight') { e.preventDefault(); show(cur + 1, true) }
      if (e.key === 'ArrowLeft') { e.preventDefault(); show(cur - 1, true) }
    })
    for (const b of tour.querySelectorAll('.arrow')) b.addEventListener('click', () => show(cur + +b.dataset.step))
    // a neighbour comes forward when it is clicked; a finger can swipe across the stage
    const cover = tour.querySelector('.cover')
    let from = null
    cover.addEventListener('pointerdown', e => { from = { x: e.clientX, y: e.clientY, touch: e.pointerType === 'touch', onControl: !!e.target.closest('.screen.on :is(input, button, .lab-h)') } })
    cover.addEventListener('pointerup', e => {
      if (!from) return
      const dx = e.clientX - from.x, dy = e.clientY - from.y, f = from
      from = null
      if (f.touch && !f.onControl && Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) return show(cur + (dx < 0 ? 1 : -1))
      const scr = e.target.closest('.screen')
      if (scr && !scr.classList.contains('on') && Math.hypot(dx, dy) < 8) show(screens.indexOf(scr))
    })
    addEventListener('resize', fit)
    tour.classList.add('live')
    fit()
    const asked = texts.findIndex(t => `#${t.id}` === location.hash)
    show(asked >= 0 ? asked : 0)
  }

  /* ── 5 · the Tandas slice: this one workspace, working. An orchestra's songs and its tandas.
     Songs go in by dragging (a mouse or a pen) or with the + button (a finger). It keeps the
     app's rules: a tanda names itself, takes its genre's colour unless given one, and holds a
     song only once. ── */
  const slice = document.getElementById('slice-tandas')
  if (slice) {
    const st = { filter: 'all', tandas: [], done: new Set() }
    let uid = 0
    const add = (songId, tandaId) => {
      let t = st.tandas.find(x => x.id === tandaId)
      if (!t) { t = { id: `t${++uid}`, songs: [], color: null }; st.tandas.push(t); st.done.add(1) }
      if (!t.songs.includes(songId)) t.songs.push(songId)
      if (t.songs.length > 1) st.done.add(2)
      draw()
    }
    const mini = (text, label, onclick) => el('button', { class: 'mini', type: 'button', title: label, 'aria-label': label, onclick }, text)
    const draw = () => {
      const scroll = [...slice.querySelectorAll('.pnl-body')].map(b => b.scrollTop)
      const lib = el('div', { class: 'pnl' }, ghead('Tango Library'),
        el('div', { class: 'ohead' }, badge(D), el('span', { class: 'oname' }, D.name), el('span', { class: 'gmeta' }, `Discography · ${SONGS.length} tracks`)),
        el('div', { class: 'tabs' }, ['all', 'tango', 'vals', 'milonga'].map(g => chip(g === 'all' ? 'All' : g, st.filter === g, () => { st.filter = g; draw() }))),
        el('div', { class: 'pnl-body' }, SONGS.filter(x => st.filter === 'all' || x.genre === st.filter).map(x =>
          el('div', { class: 'row grab', data: { drag: 'song', id: x.id }, title: 'Drag to a tanda' }, badge(D),
            el('span', { class: 'row-text' }, el('span', { class: 'row-title' }, x.title), el('span', { class: 'row-sub' }, `instrumental · ${x.year}`)),
            el('span', { class: 'row-kind', style: `--c:${KIND_COLOR[x.genre]}` }, x.genre), el('span', { class: 'row-dur' }, mmss(x.dur)),
            mini('+', `Add ${x.title} to a tanda`, () => add(x.id, st.tandas.at(-1)?.id ?? null))))))
      const tds = el('div', { class: 'pnl' }, ghead('Tandas', `${st.tandas.length} ${st.tandas.length === 1 ? 'tanda' : 'tandas'}`),
        el('div', { class: 'pnl-body pad' },
          el('div', { class: 'dropnew', data: { drop: 'new' } }, 'Drop here to create a new tanda'),
          !st.tandas.length && el('p', { class: 'ghint' }, 'No tandas here yet. Drop a song on the box above to start one.'),
          st.tandas.map(t => {
            const songs = t.songs.map(id => SONGS.find(x => x.id === id)), kind = kindOf(songs)
            return el('div', { class: 'tanda live', style: `--c:${t.color ?? (kind ? KIND_COLOR[kind] : 'var(--t3)')}`, data: { drop: 'tanda', id: t.id } },
              el('span', { class: 'bk' }),
              el('div', { class: 'tanda-head' }, el('span', { class: 'tanda-name' }, nameOf(songs, kind) || 'New tanda'), el('span', { class: 'tanda-meta' }, `${kind ?? 'mixed'} · ${songs.length} · ${mmss(sum(songs))}`)),
              el('div', { class: 'tanda-rows' }, songs.map((x, i) => el('div', { class: 'trow' }, el('span', { class: 'trow-n' }, String(i + 1)), el('span', { class: 'trow-title' }, x.title), el('span', { class: 'trow-year' }, String(x.year)), el('span', { class: 'trow-dur' }, mmss(x.dur)),
                mini('×', `Remove ${x.title} from this tanda`, () => { t.songs.splice(i, 1); draw() })))),
              el('div', { class: 'tanda-foot' },
                el('span', { class: 'swatches', role: 'group', 'aria-label': 'Bracket colour' },
                  el('button', { class: `sw auto${t.color ? '' : ' on'}`, type: 'button', title: 'Auto', 'aria-label': 'Bracket colour: auto', onclick: () => { t.color = null; draw() } }),
                  SWATCHES.map(hex => el('button', { class: `sw${t.color === hex ? ' on' : ''}`, type: 'button', style: `--s:${hex}`, title: hex, 'aria-label': `Bracket colour ${hex}`, onclick: () => { t.color = hex; st.done.add(3); draw() } }))),
                el('button', { class: 'chip quiet', type: 'button', onclick: () => { st.tandas = st.tandas.filter(x => x !== t); draw() } }, 'Delete tanda')))
          })))
      slice.replaceChildren(lib, tds)
      slice.querySelectorAll('.pnl-body').forEach((b, i) => { b.scrollTop = scroll[i] ?? 0 })
      const coach = document.getElementById('coach')
      if (coach) { const next = [1, 2, 3].find(n => !st.done.has(n)); for (const li of coach.children) { const n = +li.dataset.step; li.className = st.done.has(n) ? 'done' : n === next ? 'now' : '' } }
    }
    let drag = null
    const clear = () => slice.querySelectorAll('.over').forEach(n => n.classList.remove('over'))
    slice.addEventListener('pointerdown', e => {
      if (e.pointerType === 'touch' || e.button !== 0 || e.target.closest('button')) return
      const h = e.target.closest('[data-drag]')
      if (!h) return
      e.preventDefault()
      drag = { id: h.dataset.id, x: e.clientX, y: e.clientY, ghost: null, target: null }
    })
    addEventListener('pointermove', e => {
      if (!drag) return
      if (!drag.ghost) {
        if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 5) return
        drag.ghost = el('div', { class: 'dragghost app' }, SONGS.find(x => x.id === drag.id).title)
        document.body.append(drag.ghost)
        slice.classList.add('dragging')
      }
      drag.ghost.style.transform = `translate(${e.clientX + 14}px, ${e.clientY + 12}px)`
      clear()
      const under = document.elementFromPoint(e.clientX, e.clientY), target = under && under.closest('[data-drop]')
      drag.target = target && slice.contains(target) ? target : null
      if (drag.target) drag.target.classList.add('over')
    })
    const drop = () => {
      if (!drag) return
      const d = drag
      drag = null
      d.ghost?.remove()
      slice.classList.remove('dragging')
      clear()
      if (d.ghost && d.target) add(d.id, d.target.dataset.drop === 'tanda' ? d.target.dataset.id : null)
    }
    addEventListener('pointerup', drop)
    addEventListener('pointercancel', drop)
    addEventListener('keydown', e => { if (e.key === 'Escape' && drag) { drag.target = null; drop() } })
    draw()
  }
  /* ── 6 · the other six slices. Each is one workspace by itself, on the app's own rules and in
     its own words. The names, counts and recordings are real ones from the project's library. ── */
  const coachSet = done => {
    const coach = document.getElementById('coach')
    if (!coach) return
    const steps = [...coach.children], next = steps.find(li => !done.has(+li.dataset.step))
    for (const li of steps) li.className = done.has(+li.dataset.step) ? 'done' : li === next ? 'now' : ''
  }
  const miniBtn = (text, label, onclick) => el('button', { class: 'mini', type: 'button', title: label, 'aria-label': label, onclick }, text)
  const heart = on => svgIcon(`<path d="M7 12.2S1.6 8.9 1.6 5.2A2.9 2.9 0 0 1 7 3.9a2.9 2.9 0 0 1 5.4 1.3c0 3.7-5.4 7-5.4 7z" fill="${on ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round"/>`, 14)
  const clockIn = secs => new Date(Date.now() + secs * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })

  /* Archive: the Quarantine. A decision moves an artist's tracks and is remembered. */
  const sArchive = document.getElementById('slice-archive')
  if (sArchive) {
    const st = { waiting: [['Sexteto Cristal', 4], ['Hyperion Ensemble', 3], ['Rachael Yamagata', 2], ['Otros Aires', 2], ['Los Angeles Azules', 1]].map(([artist, n]) => ({ artist, n, unsure: false })), moved: [], last: null, done: new Set() }
    const WHERE = { tango: 'the Tango Library', cortinas: 'the Cortinas Library' }
    const move = (item, to) => { st.waiting = st.waiting.filter(x => x !== item); st.moved.push({ ...item, to }); st.last = { text: `Moved ${item.n} ${item.n === 1 ? 'track' : 'tracks'} by ${item.artist} to ${WHERE[to]}.`, item, to }; st.done.add(to === 'cortinas' ? 1 : 2); draw() }
    const undo = () => { const { item } = st.last; st.moved = st.moved.filter(x => x.artist !== item.artist); st.waiting.unshift(item); st.last = { text: 'Move undone' }; st.done.add(3); draw() }
    const draw = () => {
      const count = to => st.moved.filter(x => x.to === to).reduce((n, x) => n + x.n, 0), waiting = st.waiting.reduce((n, x) => n + x.n, 0)
      sArchive.replaceChildren(
        el('div', { class: 'pnl free' }, ghead('Archive', 'Quarantine'), el('div', { class: 'pnl-body pad' },
          el('p', { class: 'ghint' }, waiting ? `${waiting} ${waiting === 1 ? 'track is' : 'tracks are'} waiting. Nothing in their tags says tango, and the program does not know the artist.` : 'Nothing is waiting. Every track has a place.'),
          st.waiting.map(item => el('div', { class: 'qcard' }, el('div', { class: 'row-text' }, el('span', { class: 'row-title' }, item.artist), el('span', { class: 'row-sub' }, `${item.n} ${item.n === 1 ? 'track' : 'tracks'}`)),
            el('div', { class: 'chiprow' }, chip('Tango Library', false, () => move(item, 'tango')), chip('Cortinas', false, () => move(item, 'cortinas')), chip('Not sure yet', item.unsure, () => { item.unsure = !item.unsure; draw() })))))),
        el('div', { class: 'pnl free' }, ghead('Archive', 'Where it went'), el('div', { class: 'pnl-body pad' },
          el('div', { class: 'dest' }, [['Tango Library', 5262 + count('tango'), 'var(--g-tango)'], ['Cortinas Library', 1195 + count('cortinas'), 'var(--g-cortina)'], ['Quarantine', 44 + waiting, 'var(--t3)']].map(([t, n, c]) => el('div', { style: `--c:${c}` }, el('i'), el('span', {}, t), el('b', {}, n.toLocaleString('en-US'))))),
          st.last && el('p', { class: 'toast' }, st.last.text, st.last.item && el('button', { class: 'chip', type: 'button', onclick: undo }, 'Undo')),
          st.moved.length > 0 && gcap('Remembered for future imports'),
          st.moved.map(x => el('div', { class: 'orow' }, el('i', { class: 'dot', style: `--c:${x.to === 'tango' ? 'var(--g-tango)' : 'var(--g-cortina)'}` }), el('span', {}, x.artist), el('b', {}, x.to === 'tango' ? 'Tango Library' : 'Cortinas'))))))
      coachSet(st.done)
    }
    draw()
  }

  /* Tango Library: orchestras, an orchestra's page, the Inspector. */
  const sLibrary = document.getElementById('slice-library')
  if (sLibrary) {
    const R = (title, genre, year, dur, who = 'instrumental') => ({ title, genre, year, dur, who })
    const DISCO = {
      darienzo: SONGS.map(x => R(x.title, x.genre, x.year, x.dur)),
      disarli: [R('Charlemos', 'tango', 1941, 151, 'Roberto Rufino'), R('Cascabelito', 'tango', 1941, 154, 'Roberto Rufino'), R('Tarareando', 'tango', 1942, 145, 'Roberto Rufino'), R('Verdemar', 'tango', 1943, 169, 'Roberto Rufino'), R('Alma Mía', 'vals', 1940, 147, 'Roberto Rufino'), R('Pena Mulata', 'milonga', 1941, 147, 'Roberto Rufino'), R('La Mulateada', 'milonga', 1941, 141, 'Roberto Rufino')],
      troilo: [R('Toda Mi Vida', 'tango', 1941, 177, 'Francisco Fiorentino'), R('Tabernero', 'tango', 1941, 198, 'Francisco Fiorentino'), R('Malena', 'tango', 1942, 180, 'Francisco Fiorentino'), R('Gricel', 'tango', 1942, 213, 'Francisco Fiorentino'), R('Pedacito de Cielo', 'vals', 1942, 170, 'Francisco Fiorentino'), R('Acordándome de Vos', 'vals', 1942, 164, 'Francisco Fiorentino'), R('Mano Brava', 'milonga', 1941, 143, 'Francisco Fiorentino')],
      pugliese: [R('Recuerdo', 'tango', 1944, 164), R('El Arranque', 'tango', 1944, 187), R('Derecho Viejo', 'tango', 1945, 133), R('La Yumba', 'tango', 1946, 168), R('Ilusión Marina', 'vals', 1947, 122, 'Alberto Morán'), R('Tortazos', 'milonga', 1944, 154, 'Roberto Chanel')],
    }
    const st = { orch: 'darienzo', filter: 'all', favs: new Set(), done: new Set() }
    const draw = () => {
      const o = O[st.orch], rows = DISCO[st.orch].filter(x => st.filter === 'all' ? true : st.filter === 'fav' ? st.favs.has(`${st.orch}/${x.title}`) : x.genre === st.filter)
      sLibrary.replaceChildren(
        el('div', { class: 'pnl free' }, ghead('Tango Library', 'Orchestras'), el('div', { class: 'pnl-body' }, el('span', { class: 'gcap pad' }, 'The Big Four'),
          Object.keys(DISCO).map(k => el('button', { class: `orow btn-row${k === st.orch ? ' on' : ''}`, type: 'button', 'aria-pressed': String(k === st.orch), onclick: () => { if (k !== st.orch) st.done.add(1); st.orch = k; st.filter = 'all'; draw() } }, badge(O[k], O[k].ini), el('span', {}, O[k].short), el('b', {}, O[k].n))))),
        el('div', { class: 'pnl' }, el('div', { class: 'ohead' }, badge(o, o.ini), el('span', { class: 'oname' }, o.name), el('span', { class: 'gmeta' }, o.years)),
          el('div', { class: 'tabs' }, chip('Discography', true), chip('Tandas')),
          el('div', { class: 'tabs' }, [['all', 'All'], ['tango', 'tango'], ['vals', 'vals'], ['milonga', 'milonga']].map(([g, t]) => chip(t, st.filter === g, () => { st.filter = g; if (g !== 'all') st.done.add(2); draw() })),
            el('button', { class: `chip${st.filter === 'fav' ? ' on' : ''}`, type: 'button', onclick: () => { st.filter = 'fav'; draw() } }, heart(true), 'Favorites')),
          el('div', { class: 'pnl-body' }, rows.length ? rows.map(x => { const key = `${st.orch}/${x.title}`, fav = st.favs.has(key)
            return el('div', { class: 'row five' }, el('button', { class: `mini heart${fav ? ' on' : ''}`, type: 'button', 'aria-pressed': String(fav), title: fav ? 'Remove from favorites' : 'Like', 'aria-label': `${fav ? 'Remove from favorites' : 'Like'}: ${x.title}`, onclick: () => { fav ? st.favs.delete(key) : st.favs.add(key); st.done.add(3); draw() } }, heart(fav)),
              el('span', { class: 'row-text' }, el('span', { class: 'row-title' }, x.title), el('span', { class: 'row-sub' }, `${x.who} · ${x.year}`)), el('span', { class: 'row-kind', style: `--c:${KIND_COLOR[x.genre]}` }, x.genre), el('span', { class: 'row-dur' }, mmss(x.dur))) })
            : el('p', { class: 'ghint pad' }, st.filter === 'fav' ? 'No favourites here yet. The heart beside a recording marks it.' : 'Nothing matches these filters.'))),
        el('div', { class: 'pnl free' }, ghead('Inspector'), el('div', { class: 'pnl-body pad' }, el('p', { class: 'oname' }, o.name, el('span', { class: 'gmeta' }, ` ${o.years}`)),
          gcap('What to listen for', 'acc'), el('p', { class: 'prose' }, o.tell), gcap('For dancers', 'acc'), el('p', { class: 'prose' }, o.dancers))))
      coachSet(st.done)
    }
    draw()
  }

  /* Cortinas: the library and the Lab. Each cortina keeps its own cut; the file is never changed. */
  const sCortinas = document.getElementById('slice-cortinas')
  if (sCortinas) {
    const list = [['Why Do Fools Fall In Love?', 'Frankie Lymon + The Teenagers', 150, 3], ["'Tain't What You Do", 'Jimmy Lunceford', 182, 7], ['At Last', 'Etta James', 181, 11]].map(([title, artist, dur, seed]) => ({ title, artist, dur, seed, cut: null }))
    const st = { sel: -1, done: new Set() }
    const N = 120
    const shape = (seed, i) => { const t = i / N; return Math.min(1, 0.2 + 0.5 * Math.abs(Math.sin(t * (6 + seed)) * Math.cos(t * (2 + seed / 3))) + 0.28 * Math.abs(Math.sin((i + seed * 31) * 12.9898) * 43758.5453 % 1)) }
    const lenOf = c => c.cut ? (c.cut.z - c.cut.a) * c.dur : c.dur
    const draw = () => {
      const c = list[st.sel]
      const lib = el('div', { class: 'pnl free' }, ghead('Cortinas Library', '1,195 tracks'), el('div', { class: 'pnl-body' }, list.map((x, i) =>
        el('button', { class: `row plain btn-row${i === st.sel ? ' on' : ''}`, type: 'button', 'aria-pressed': String(i === st.sel), onclick: () => { st.sel = i; st.done.add(1); draw() } },
          el('span', { class: 'row-text' }, el('span', { class: 'row-title' }, x.title), el('span', { class: 'row-sub' }, x.cut ? `${x.artist} · cut from ${mmss(x.dur)}` : x.artist)), x.cut ? el('span', { class: 'tag cort' }, 'Cortina cut') : el('span'), el('span', { class: 'row-dur' }, mmss(lenOf(x)))))))
      if (!c) return sCortinas.replaceChildren(lib, el('div', { class: 'pnl free' }, ghead('Cortinas Lab'), el('div', { class: 'pnl-body pad center' }, el('p', { class: 'ghint' }, 'Select a cortina to cut it: where it starts, where it ends, how it fades.')))), coachSet(st.done)
      const v = c.cut ?? { a: 0, z: 1, fi: 0, fo: 0 }
      const bars = Array.from({ length: N }, (_, i) => el('i', { style: `height:${Math.round(shape(c.seed, i) * 100)}%` }))
      const hin = el('span', { class: 'lab-h in', title: 'In' }), hout = el('span', { class: 'lab-h out', title: 'Out' }), fin = el('span', { class: 'lab-f in' }), fout = el('span', { class: 'lab-f out' }), tin = el('span', { class: 'lab-t', title: 'Fade in' }), tout = el('span', { class: 'lab-t', title: 'Fade out' })
      const wave = el('div', { class: 'wave tall' }, el('div', { class: 'wave-bars' }, bars), fin, fout, hin, hout, tin, tout)
      const out = { a: el('b'), z: el('b'), plays: el('b'), fi: el('b'), fo: el('b') }
      const paint = () => {
        bars.forEach((bar, i) => bar.classList.toggle('out', i / N < v.a || i / N > v.z))
        hin.style.left = `${v.a * 100}%`; hout.style.left = `${v.z * 100}%`
        fin.style.left = `${v.a * 100}%`; fin.style.width = `${v.fi * 100}%`
        fout.style.left = `${(v.z - v.fo) * 100}%`; fout.style.width = `${v.fo * 100}%`
        tin.style.left = `${(v.a + v.fi) * 100}%`; tout.style.left = `${(v.z - v.fo) * 100}%`
        out.a.textContent = mmss(v.a * c.dur); out.z.textContent = mmss(v.z * c.dur); out.plays.textContent = mmss((v.z - v.a) * c.dur)
        out.fi.textContent = v.fi ? `${(v.fi * c.dur).toFixed(1)} s` : 'none'; out.fo.textContent = v.fo ? `${(v.fo * c.dur).toFixed(1)} s` : 'none'
      }
      let held = null
      const set = (which, x) => {
        const span = () => v.z - v.a
        if (which === 'in') v.a = Math.max(0, Math.min(x, v.z - 0.05))
        if (which === 'out') v.z = Math.min(1, Math.max(x, v.a + 0.05))
        if (which === 'fin') v.fi = Math.max(0, Math.min(x - v.a, span() / 2))
        if (which === 'fout') v.fo = Math.max(0, Math.min(v.z - x, span() / 2))
        v.fi = Math.min(v.fi, span() / 2); v.fo = Math.min(v.fo, span() / 2)
        c.cut = v; st.done.add(2); paint()
      }
      for (const [node, which] of [[hin, 'in'], [hout, 'out'], [tin, 'fin'], [tout, 'fout']]) {
        node.addEventListener('pointerdown', e => { held = which; node.setPointerCapture(e.pointerId); e.preventDefault() })
        node.addEventListener('pointermove', e => { if (held !== which) return; const r = wave.getBoundingClientRect(); set(which, Math.max(0, Math.min(1, (e.clientX - r.left) / r.width))) })
        const end = () => { if (held === which) { held = null; draw() } }
        node.addEventListener('pointerup', end); node.addEventListener('pointercancel', end)
      }
      sCortinas.replaceChildren(lib, el('div', { class: 'pnl free' }, ghead('Cortinas Lab', 'Bracket: trim · Tab: fade'), el('div', { class: 'pnl-body pad' },
        el('p', { class: 'oname' }, c.title, el('span', { class: 'gmeta' }, ` ${c.artist} · ${mmss(c.dur)}`)), wave,
        el('div', { class: 'readout' }, el('span', {}, 'In ', out.a), el('span', {}, 'Out ', out.z), el('span', { class: 'acc' }, 'Plays ', out.plays), el('span', {}, 'Fade in ', out.fi), el('span', {}, 'Fade out ', out.fo)),
        el('div', { class: 'chiprow' }, el('button', { class: 'chip', type: 'button', disabled: !c.cut, onclick: () => { c.cut = null; st.done.add(3); draw() } }, 'Reset to default'), el('span', { class: 'gmeta' }, c.cut ? 'The cut is kept beside the song. The file is not changed.' : 'It plays whole.')))))
      paint(); coachSet(st.done)
    }
    draw()
  }

  /* Queue: a night in DJ mode. Blocks move as one; the same title twice is marked. */
  const sQueue = document.getElementById('slice-queue')
  if (sQueue) {
    const T = (orch, ini, kind, who, songs) => ({ orch, ini, kind, songs: songs.map(([title, year, dur, w]) => ({ title, year, dur, who: w ?? who })) })
    const lib = {
      darienzo: T(O.darienzo, 'D', 'tango', 'instrumental', [['Nueve de Julio', 1935, 186], ['El Flete', 1936, 180], ['La Viruta', 1936, 143], ['El Choclo', 1937, 155]]),
      disarli: T(O.disarli, 'DS', 'tango', 'Roberto Rufino', [['Charlemos', 1941, 151], ['Cascabelito', 1941, 154], ['Tarareando', 1942, 145], ['Verdemar', 1943, 169]]),
      troilo: T(O.troilo, 'T', 'tango', 'Francisco Fiorentino', [['Toda Mi Vida', 1941, 177], ['Tabernero', 1941, 198], ['Malena', 1942, 180], ['Gricel', 1942, 213]]),
      pugliese: T(O.pugliese, 'P', 'tango', 'instrumental', [['Recuerdo', 1944, 164], ['El Arranque', 1944, 187], ['Derecho Viejo', 1945, 133], ['La Yumba', 1946, 168]]),
      troiloVals: T(O.troilo, 'T', 'vals', 'Francisco Fiorentino', [['Pedacito de Cielo', 1942, 170], ['Acordándome de Vos', 1942, 164], ['Tu Diagnóstico', 1941, 135]]),
    }
    const CORT = { cortina: true, title: 'Why Do Fools Fall In Love?', artist: 'Frankie Lymon + The Teenagers', dur: 38 }
    let uid = 0
    const blockOf = key => ({ id: `b${++uid}`, key, ...lib[key] }), cort = () => ({ id: `b${++uid}`, ...CORT })
    const st = { dj: true, blocks: [blockOf('darienzo'), cort(), blockOf('disarli'), cort(), blockOf('troiloVals')], done: new Set() }
    const fold = t => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()
    const moveTo = (id, at) => { const i = st.blocks.findIndex(b => b.id === id); if (i < 0 || at === i || at === i + 1) return; const [b] = st.blocks.splice(i, 1); st.blocks.splice(at > i ? at - 1 : at, 0, b); st.done.add(1); draw() }
    const draw = () => {
      const scroll = sQueue.querySelector('.qbody')?.scrollTop ?? 0
      let n = 0
      const first = new Map(), tracks = st.blocks.reduce((k, b) => k + (b.cortina ? 1 : b.songs.length), 0), secs = st.blocks.reduce((k, b) => k + (b.cortina ? b.dur : sum(b.songs)), 0)
      const q = el('div', { class: 'pnl free' }, ghead('Queue', `${tracks} ${tracks === 1 ? 'track' : 'tracks'} · ${Math.round(secs / 60)}m`),
        el('div', { class: 'qbar' }, el('span', { class: 'seg', role: 'group', 'aria-label': 'Queue mode' },
          el('button', { class: `segb${st.dj ? '' : ' on'}`, type: 'button', 'aria-pressed': String(!st.dj), onclick: () => { st.dj = false; draw() } }, 'Listening'),
          el('button', { class: `segb${st.dj ? ' on' : ''}`, type: 'button', 'aria-pressed': String(st.dj), onclick: () => { st.dj = true; draw() } }, 'DJ')),
          st.dj && lock(), st.dj && el('span', { class: 'qlegend' }, ['tango', 'vals', 'milonga', 'cortina'].map(k => el('span', { style: `--c:${KIND_COLOR[k]}` }, k[0].toUpperCase(), el('i'))))),
        el('div', { class: `pnl-body qbody${st.dj ? ' dj' : ''}`, data: { drop: 'queue' } },
          !st.blocks.length && el('p', { class: 'ghint pad' }, 'Drag tracks here from the Library — this is where the night gets built.'),
          st.blocks.map((b, bi) => {
            const tools = el('span', { class: 'btools' }, bi > 0 && miniBtn('↑', 'Up', () => moveTo(b.id, bi - 1)), bi < st.blocks.length - 1 && miniBtn('↓', 'Down', () => moveTo(b.id, bi + 2)), miniBtn('×', 'Remove from queue', () => { st.blocks.splice(bi, 1); draw() }))
            if (b.cortina) { n++; return el('div', { class: 'qcort movable', data: { block: b.id } }, el('span', { class: 'row-text' }, el('span', { class: 'row-title' }, b.title), el('span', { class: 'row-sub' }, b.artist)), el('span', { class: 'tag cort' }, 'Cortina'), el('span', { class: 'row-dur' }, mmss(b.dur)), tools) }
            return el('div', { class: 'qgroup movable', style: `--c:${KIND_COLOR[b.kind]}`, data: { block: b.id } }, el('span', { class: 'bk', data: { drag: b.id }, title: 'Drag to change when it plays' }), tools,
              b.songs.map(x => { n++; const key = fold(x.title), rep = st.dj && first.has(key); if (!first.has(key)) first.set(key, n); if (rep) st.done.add(3)
                return el('div', { class: 'qrow' }, el('span', { class: 'qn' }, String(n)), badge(b.orch, b.ini), el('span', { class: 'row-text' }, el('span', { class: 'row-title' }, x.title),
                  el('span', { class: 'row-sub with-tag' }, el('span', { class: 'sub-t' }, `${b.orch.short} · ${x.who} · ${x.year}`), rep && el('span', { class: 'rep', title: `Already played tonight — first at #${first.get(key)}.` }, 'Already tonight'))), el('span', { class: 'row-dur' }, mmss(x.dur))) }))
          }), el('div', { class: 'qline', hidden: true })),
        el('div', { class: 'qfoot' }, gcap('Ends at', 'acc'), el('b', {}, st.blocks.length ? clockIn(secs) : '—'), el('span', { class: 'gmeta' }, 'if you press play now')))
      const src = el('div', { class: 'pnl free' }, ghead('Tandas', 'ready to add'), el('div', { class: 'pnl-body pad' }, ['troilo', 'pugliese', 'darienzo'].map(key => { const t = lib[key], ys = t.songs.map(x => x.year)
        return el('div', { class: 'tanda', style: `--c:${KIND_COLOR[t.kind]}` }, el('span', { class: 'bk' }),
          el('div', { class: 'tanda-head' }, el('span', { class: 'tanda-name' }, `${t.orch.short} · ${t.kind} · ${Math.min(...ys)}–${Math.max(...ys)}`), el('span', { class: 'tanda-meta' }, `${t.kind} · ${t.songs.length} · ${mmss(sum(t.songs))}`)),
          el('div', { class: 'tanda-foot' }, el('span', { class: 'gmeta' }, t.songs.map(x => x.title).join(' · ')), el('button', { class: 'chip', type: 'button', onclick: () => { st.blocks.push(blockOf(key)); st.done.add(2); draw() } }, 'Add to queue'))) })))
      sQueue.replaceChildren(q, src)
      sQueue.querySelector('.qbody').scrollTop = scroll
      coachSet(st.done)
    }
    // a block is carried by its bracket; a line shows where it will land
    let drag = null
    sQueue.addEventListener('pointerdown', e => { if (e.pointerType === 'touch' || e.button !== 0) return; const h = e.target.closest('[data-drag]'); if (!h) return; e.preventDefault(); drag = { id: h.dataset.drag, y: e.clientY, live: false, at: null } })
    addEventListener('pointermove', e => {
      if (!drag) return
      if (!drag.live && Math.abs(e.clientY - drag.y) < 5) return
      drag.live = true; sQueue.classList.add('dragging')
      const body = sQueue.querySelector('.qbody'), line = body.querySelector('.qline'), blocks = [...body.querySelectorAll('.movable')], br = body.getBoundingClientRect()
      let at = blocks.length, top = blocks.length ? blocks.at(-1).getBoundingClientRect().bottom - br.top + body.scrollTop + 3 : 8
      for (let i = 0; i < blocks.length; i++) { const r = blocks[i].getBoundingClientRect(); if (e.clientY < r.top + r.height / 2) { at = i; top = r.top - br.top + body.scrollTop - 5; break } }
      drag.at = at; line.hidden = false; line.style.top = `${top}px`
    })
    const dropQ = () => { if (!drag) return; const d = drag; drag = null; sQueue.classList.remove('dragging'); const line = sQueue.querySelector('.qline'); if (line) line.hidden = true; if (d.live && d.at !== null) moveTo(d.id, d.at) }
    addEventListener('pointerup', dropQ); addEventListener('pointercancel', dropQ)
    draw()
  }

  /* Deck: the controls, keeping time without sound. */
  const sDeck = document.getElementById('slice-deck')
  if (sDeck) {
    const st = { dj: false, playing: true, pos: 81, ask: null, done: new Set() }
    const DUR = 213
    const transport = el('div', { class: 'gfx span2' })
    const guard = (question, yes) => { if (!st.dj) return yes(); st.ask = { question, yes }; st.done.add(1); drawT() }
    const drawT = () => {
      transport.replaceChildren(ghead('Deck', st.dj ? 'DJ Lock on' : 'Listening'), el('div', { class: 'gbody center' },
        el('span', { class: 'seg', role: 'group', 'aria-label': 'Deck mode' },
          el('button', { class: `segb${st.dj ? '' : ' on'}`, type: 'button', 'aria-pressed': String(!st.dj), onclick: () => guard('Are you sure you want to leave DJ Lock? The floor’s protections come off.', () => { st.dj = false; drawT() }) }, 'Listening'),
          el('button', { class: `segb${st.dj ? ' on' : ''}`, type: 'button', 'aria-pressed': String(st.dj), onclick: () => { st.dj = true; drawT() } }, 'DJ')),
        el('span', { class: 'deck-title' }, 'Gricel'), el('span', { class: 'row-sub' }, 'Troilo · Francisco Fiorentino · 1942'),
        el('div', { class: 'deck-ctl' }, st.dj && lock(), el('button', { class: 'play', type: 'button', 'aria-label': st.playing ? 'Pause' : 'Play', onclick: () => st.playing ? guard('Are you sure you want to pause the music?', () => { st.playing = false; drawT() }) : (st.playing = true, drawT()) }, svgIcon(st.playing ? ICON.pause : ICON.play, 16))),
        el('button', { class: `seekline btn-seek${st.dj ? ' locked' : ''}`, type: 'button', title: st.dj ? 'Seeking is locked in DJ mode' : 'Seek', 'aria-label': 'Seek', onclick: e => { if (st.dj) { st.done.add(1); coachSet(st.done); return } const r = e.currentTarget.getBoundingClientRect(); st.pos = Math.max(0, Math.min(DUR - 1, ((e.clientX - r.left) / r.width) * DUR)); drawT() } }, el('i', { id: 'dk-fill', style: `width:${(st.pos / DUR) * 100}%` })),
        el('span', { class: 'gmeta', id: 'dk-time' }, `${mmss(st.pos)} / ${mmss(DUR)}${st.dj ? ' · seeking is locked in DJ mode' : ''}`)))
      if (st.ask) transport.append(el('div', { class: 'gate', role: 'alertdialog', 'aria-label': st.ask.question }, el('div', { class: 'gate-in' }, gcap('Live — protected', 'live'), el('p', {}, st.ask.question),
        el('div', { class: 'gate-acts' }, chip('Cancel', false, () => { st.ask = null; drawT() }), chip('Continue', true, () => { const yes = st.ask.yes; st.ask = null; yes() })))))
      coachSet(st.done)
    }
    setInterval(() => { if (!st.playing) return; st.pos = (st.pos + 0.25) % DUR; const f = document.getElementById('dk-fill'), t = document.getElementById('dk-time'); if (f) f.style.width = `${(st.pos / DUR) * 100}%`; if (t) t.textContent = `${mmss(st.pos)} / ${mmss(DUR)}${st.dj ? ' · seeking is locked in DJ mode' : ''}` }, 250)
    const box = (g, cls) => { const b = el('div', { class: `gfx ${cls}`, data: { g } }); G[g](b); return b }
    sDeck.replaceChildren(transport, box('eq', 'span4'), box('normalize', 'span2'), box('volume', 'span2'), box('gap', 'span2'), box('outputs', 'span3'), box('cue', 'span3'))
    const check = () => { if ([...sDeck.querySelectorAll('[data-g="eq"] .chip')].some((c, i) => i > 0 && c.classList.contains('on'))) st.done.add(2); if (sDeck.querySelector('[data-g="volume"] .ctl b')?.textContent.includes('dB')) st.done.add(3); coachSet(st.done) }
    sDeck.addEventListener('click', check); sDeck.addEventListener('input', check)
    drawT()
  }

  /* Your workspace: one small window of the app, and the settings that change it. */
  const sYours = document.getElementById('slice-yours')
  if (sYours) {
    const GROUNDS = ['#0A1A30', '#0B1322', '#101318', '#1E2A38', '#0C3040', '#0F3226', '#1D1F4A', '#2D1A45', '#3A1728', '#35200F']
    const W = { layouts: ['Layouts', 'Diseños'], library: ['Tango Library', 'Discoteca de Tango'], cortinas: ['Cortinas Library', 'Discoteca de Cortinas'], queue: ['Queue', 'Cola'], archive: ['Archive', 'El Archivo'], settings: ['Settings', 'Ajustes'], type: ['Panel type', 'Tipo de panel'], save: ['Save current layout…', 'Guardar diseño actual…'] }
    const st = { es: false, accent: ACCENTS[0], ground: GROUNDS[0], scale: 115, panel: 'library', menu: false, done: new Set() }
    const draw = () => {
      const t = k => W[k][st.es ? 1 : 0]
      const body = st.panel === 'library' ? tangos.slice(0, 4).map(x => songRow(D, x.title, `instrumental · ${x.year}`, mmss(x.dur)))
        : st.panel === 'cortinas' ? [['Why Do Fools Fall In Love?', 'Frankie Lymon + The Teenagers', '2:30'], ["'Tain't What You Do", 'Jimmy Lunceford', '3:02'], ['At Last', 'Etta James', '3:01']].map(([a, b2, d]) => el('div', { class: 'row plain' }, el('span', { class: 'row-text' }, el('span', { class: 'row-title' }, a), el('span', { class: 'row-sub' }, b2)), el('span'), el('span', { class: 'row-dur' }, d)))
        : tangos.slice(0, 3).map((x, i) => el('div', { class: 'qrow' }, el('span', { class: 'qn' }, String(i + 1)), badge(D), el('span', { class: 'row-text' }, el('span', { class: 'row-title' }, x.title), el('span', { class: 'row-sub' }, `D'Arienzo · instrumental · ${x.year}`)), el('span', { class: 'row-dur' }, mmss(x.dur))))
      const win = el('div', { class: 'miniwin', style: `--am:${st.accent};background:${st.ground}` }, el('div', { class: 'miniwin-in', style: `zoom:${st.scale / 115}` },
        el('div', { class: 'wside lit' }, el('span', { class: 'wbrand' }, el('i'), 'La Tangoteca'), gcap(t('layouts')), el('span', { class: 'witem on' }, t('library')), el('span', { class: 'witem' }, t('archive')), el('span', { class: 'witem quiet' }, `+ ${t('save')}`), el('span', { class: 'wgrow' }), el('span', { class: 'witem' }, t('settings'))),
        el('div', { class: 'mpanel' }, el('button', { class: 'wname btn-plain', type: 'button', 'aria-expanded': String(st.menu), onclick: () => { st.menu = !st.menu; draw() } }, t(st.panel), el('i', { class: 'caret' })),
          st.menu && el('div', { class: 'wmenu float' }, gcap(t('type')), ['library', 'cortinas', 'queue'].map(k => el('button', { class: `witem btn-plain${k === st.panel ? ' on' : ''}`, type: 'button', onclick: () => { if (k !== st.panel) st.done.add(3); st.panel = k; st.menu = false; draw() } }, t(k)))),
          el('div', { class: 'mrows' }, body))))
      const swatches = (list, cur, label, pick) => el('span', { class: 'swatches big', role: 'group', 'aria-label': label }, list.map(hex => el('button', { class: `sw${hex === cur ? ' on' : ''}`, type: 'button', style: `--s:${hex}`, title: hex, 'aria-label': `${label} ${hex}`, onclick: () => pick(hex) })))
      const range = el('input', { type: 'range', min: '100', max: '150', step: '5', value: String(st.scale), class: 'rangy', 'aria-label': 'Workspace scale, in percent' })
      range.addEventListener('change', () => { st.scale = +range.value; draw() })
      const settings = el('div', { class: 'pnl free' }, ghead('Settings'), el('div', { class: 'pnl-body pad setlist' },
        el('div', { class: 'setrow' }, el('span', {}, 'Language'), el('span', { class: 'seg' }, el('button', { class: `segb${st.es ? '' : ' on'}`, type: 'button', 'aria-pressed': String(!st.es), onclick: () => { st.es = false; draw() } }, 'English'), el('button', { class: `segb${st.es ? ' on' : ''}`, type: 'button', 'aria-pressed': String(st.es), onclick: () => { st.es = true; draw() } }, 'Español'))),
        el('div', { class: 'setrow' }, el('span', {}, 'Workspace scale'), el('span', { class: 'ctl' }, range, el('b', {}, `${st.scale}%`))),
        el('div', { class: 'setrow col' }, el('span', {}, 'Highlight colour'), swatches(ACCENTS, st.accent, 'Highlight colour', hex => { st.accent = hex; st.done.add(1); draw() })),
        el('div', { class: 'setrow col' }, el('span', {}, 'Background colour'), swatches(GROUNDS, st.ground, 'Background colour', hex => { st.ground = hex; st.done.add(2); draw() })),
        el('p', { class: 'ghint' }, 'To change what the panel shows, press its name in the window.')))
      sYours.replaceChildren(win, settings)
      coachSet(st.done)
    }
    draw()
  }
})()
