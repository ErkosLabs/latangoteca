/* La Tangoteca — the website's account pages: asking for a place, signing in, and the account.

   The pages talk to one small set of calls (`api` below). There are two ways to answer them:

   · LIVE — the real accounts, the same ones the app uses (Supabase). The address and the public
     key come from config.js, which the build writes from the project's .env. That key is public
     by design: what protects people's data is the rules in the database (supabase/schema.sql),
     which let a signed-in person read only their own reports and profile. The secret key is
     never used here, or anywhere in a page.
   · SAMPLE — only in the preview, when the address ends in ?sample=1. The preview server puts a
     made-up person into the page (site/sample/account.json, never built into the site), so
     every screen can be walked through without a real account.

   With neither, each page says plainly that it is not open, and sends nothing anywhere.

   No password is ever stored by this script. Supabase's own library keeps the signed-in session
   in the browser, as it does on every site that uses it. */
(() => {
  'use strict'
  const $ = id => document.getElementById(id)
  const show = (node, on = true) => { if (node) node.hidden = !on }
  const say = (node, text) => { if (!node) return; node.textContent = text; node.hidden = !text }
  const page = document.body.dataset.page
  const SAMPLE = window.__SAMPLE__ || null
  const FLAG = 'tangoteca.signedin' // tells the top bar, on every page, that someone is signed in
  const store = SAMPLE ? sessionStorage : localStorage // the sample never outlives its tab
  const flag = on => { try { on ? store.setItem(FLAG, '1') : store.removeItem(FLAG) } catch { /* a private window */ } }
  const keep = href => SAMPLE ? `${href.split('#')[0]}${href.includes('?') ? '&' : '?'}sample=1${href.includes('#') ? '#' + href.split('#')[1] : ''}` : href
  const here = file => new URL(file, location.href).href.split(/[?#]/)[0]
  // the site's public address, for links that go out by email: an invitation written from the
  // preview must still point at the real site
  const publicUrl = file => (window.TANGOTECA && window.TANGOTECA.site ? new URL(file, window.TANGOTECA.site).href : here(file))

  /* ── the calls: sample ── */
  const wait = () => new Promise(r => setTimeout(r, 350)) // long enough to see the button answer
  const sample = SAMPLE && (() => {
    // ?sample=1&dev=1 shows the developer's view of the sample; it is remembered for the tab
    try { if (/[?&]dev=1/.test(location.search)) sessionStorage.setItem('sample.dev', '1'); if (/[?&]dev=0/.test(location.search)) sessionStorage.removeItem('sample.dev') } catch { /* a private window */ }
    const asDev = () => { try { return sessionStorage.getItem('sample.dev') === '1' } catch { return false } }
    return {
      async signedIn() { try { return sessionStorage.getItem(FLAG) === '1' } catch { return false } },
      async request({ email }) { await wait(); return { email } },
      async signIn({ email, password }) { await wait(); if (!email || !password) throw new Error('Enter your email and your password.'); flag(true) },
      async signUp({ email, password }) {
        await wait()
        if (!SAMPLE.invited.includes(email.trim().toLowerCase())) throw new Error('This email has not been invited yet. La Tangoteca is in closed testing.')
        if (password.length < 8) throw new Error('Choose a password of at least eight characters.')
        return { message: 'Check your email to confirm the account, then sign in.' }
      },
      async reset() { await wait(); return 'If that email has an account, a link to choose a new password is on its way.' },
      async me() { return { ...SAMPLE.me, role: asDev() ? 'dev' : SAMPLE.me.role } },
      async reports() { return SAMPLE.reports },
      async saveName(name) { await wait(); SAMPLE.me.name = name },
      async changePassword(password) { await wait(); if (password.length < 8) throw new Error('Choose a password of at least eight characters.') },
      async signOut() { flag(false) },
      async requests() { return SAMPLE.requests ?? [] },
      async decide(id, approve) { await wait(); const r = (SAMPLE.requests ?? []).find(x => x.id === id); if (r) r.status = approve ? 'approved' : 'set_aside' },
      onRecovery() {},
    }
  })()

  /* ── the calls: live ── */
  const live = !SAMPLE && window.TANGOTECA && window.supabase && (() => {
    const sb = window.supabase.createClient(window.TANGOTECA.url, window.TANGOTECA.key)
    // the service's own messages, in plain words. Anything unknown is shown as it came.
    const plain = error => {
      const m = String(error?.message ?? '').toLowerCase()
      const text = m.includes('not_invited') || m.includes('database error saving new user') ? 'This email has not been invited yet. La Tangoteca is in closed testing.'
        : m.includes('invalid login credentials') ? 'That email and password do not match an account.'
        : m.includes('email not confirmed') ? 'Check your email to confirm the account, then sign in.'
        : m.includes('already registered') ? 'There is already an account with this email. Sign in, or ask for a new password.'
        : m.includes('should be at least') || m.includes('weak') ? 'Choose a password of at least eight characters.'
        : m.includes('should be different') ? 'That is the password you already have.'
        : m.includes('rate limit') || m.includes('requests_busy') || m.includes('too many') ? 'Too many tries just now. Wait a few minutes and try again.'
        : m.includes('invalid_request') ? 'Check your name and your email, and try again.'
        : m.includes('could not find the function') || m.includes('does not exist') ? 'This part is not open yet.'
        : m.includes('not_allowed') ? 'Only the developer can do that.'
        : m.includes('failed to fetch') || m.includes('network') ? 'The account service could not be reached. Check your connection and try again.'
        : (error?.message || 'That did not work. Try again in a moment.')
      return new Error(text)
    }
    const must = ({ data, error }) => { if (error) throw plain(error); return data }
    const user = async () => (await sb.auth.getSession()).data.session?.user ?? null
    return {
      async signedIn() { const u = await user(); flag(!!u); return !!u },
      async request({ name, email, about }) { must(await sb.rpc('request_place', { p_name: name.trim(), p_email: email.trim(), p_about: about.trim() || null })); return { email } },
      async signIn({ email, password }) { must(await sb.auth.signInWithPassword({ email: email.trim(), password })); flag(true) },
      async signUp({ email, password }) {
        if (password.length < 8) throw new Error('Choose a password of at least eight characters.')
        const data = must(await sb.auth.signUp({ email: email.trim(), password, options: { emailRedirectTo: here('signin.html') } }))
        if (data.session) { flag(true); return { signedIn: true } }
        return { message: 'Check your email to confirm the account, then sign in.' }
      },
      async reset({ email }) {
        // the answer is the same whether or not the email has an account, so nobody can use this to find out
        await sb.auth.resetPasswordForEmail(email.trim(), { redirectTo: here('signin.html') })
        return 'If that email has an account, a link to choose a new password is on its way.'
      },
      async me() {
        const u = await user()
        const { data } = await sb.from('profiles').select('display_name, role').eq('id', u.id).maybeSingle()
        return { name: data?.display_name || '', email: u.email, role: data?.role || 'user' }
      },
      async reports() {
        const u = await user()
        return must(await sb.from('feedback').select('id, kind, body, expected, felt, screen, status, fixed_in, created_at').eq('user_id', u.id).neq('kind', 'error').order('created_at', { ascending: false })) ?? []
      },
      async saveName(name) { const u = await user(); must(await sb.from('profiles').upsert({ id: u.id, display_name: name })) },
      async changePassword(password) { if (password.length < 8) throw new Error('Choose a password of at least eight characters.'); must(await sb.auth.updateUser({ password })) },
      async signOut() { await sb.auth.signOut(); flag(false) },
      async requests() { return must(await sb.from('join_requests').select('id, name, email, about, status, created_at').order('created_at', { ascending: false })) ?? [] },
      async decide(id, approve) { must(await sb.rpc('decide_request', { p_id: id, p_approve: approve })) },
      onRecovery(run) { sb.auth.onAuthStateChange(event => { if (event === 'PASSWORD_RECOVERY') run() }) },
    }
  })()

  const api = sample || live
  if (!api) {
    // not open: say so, and leave the forms out
    flag(false)
    document.querySelectorAll('.offline').forEach(n => show(n))
    document.querySelectorAll('#join-form, #si-form, .seg.wide').forEach(n => show(n, false))
    if (page === 'account') location.replace('signin.html')
    return
  }

  const busy = (form, on) => { const b = form.querySelector('button[type="submit"]'); if (b) { b.disabled = on; b.classList.toggle('busy', on) } }
  const guard = (form, errNode, run) => form.addEventListener('submit', async e => {
    e.preventDefault()
    say(errNode, '')
    busy(form, true)
    try { await run(Object.fromEntries(new FormData(form))) } catch (err) { say(errNode, err.message || 'That did not work. Try again in a moment.') } finally { busy(form, false) }
  })
  const emailOk = v => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim())
  const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n }
  const day = iso => new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' })

  /* ── asking for a place ── */
  if (page === 'join') {
    const form = $('join-form')
    guard(form, $('join-err'), async d => {
      if (!d.name.trim()) throw new Error('Tell me your name.')
      if (!emailOk(d.email)) throw new Error('That email does not look complete.')
      const { email } = await api.request(d)
      $('join-to').textContent = email.trim()
      show(form, false); show($('join-done'))
    })
  }

  /* ── signing in, creating the account, choosing a new password ── */
  if (page === 'signin') (async () => {
    const form = $('si-form'), reset = $('reset-form'), fresh = $('new-form'), seg = document.querySelector('.seg.wide'), tabs = [...seg.querySelectorAll('.segb')]
    const head = (title, lede) => { $('si-title').textContent = title; $('si-lede').textContent = lede }
    // someone who followed the "new password" link in their email arrives signed in, to choose one
    const recovering = /type=recovery/.test(location.hash)
    const toNew = () => { show(form, false); show(reset, false); show(seg, false); show(fresh); head('A new password.', 'Choose the password you will use from now on, here and in the app.') }
    api.onRecovery(toNew)
    if (recovering) toNew()
    else if (await api.signedIn()) return location.replace(keep('account.html'))

    let mode = 'in'
    const setMode = m => {
      mode = m
      tabs.forEach(t => { const on = t.dataset.mode === m; t.classList.toggle('on', on); t.setAttribute('aria-selected', String(on)) })
      head(m === 'in' ? 'Sign in.' : 'Create your account.', m === 'in' ? 'The same account you use in the app.' : 'For people who have been invited to the testing. It is the account the app uses too.')
      $('si-submit').textContent = m === 'in' ? 'Sign in' : 'Create account'
      $('s-pass').autocomplete = m === 'in' ? 'current-password' : 'new-password'
      show($('si-hint'), m === 'up'); show($('si-forgot'), m === 'in')
      say($('si-err'), ''); say($('si-ok'), '')
    }
    tabs.forEach(t => t.addEventListener('click', () => setMode(t.dataset.mode)))
    $('s-show').addEventListener('click', e => { const on = $('s-pass').type === 'password'; $('s-pass').type = on ? 'text' : 'password'; e.currentTarget.textContent = on ? 'Hide' : 'Show'; e.currentTarget.setAttribute('aria-pressed', String(on)) })
    guard(form, $('si-err'), async d => {
      say($('si-ok'), '')
      if (!emailOk(d.email)) throw new Error('That email does not look complete.')
      if (mode === 'in') { await api.signIn(d); location.href = keep('account.html'); return }
      const made = await api.signUp(d)
      if (made.signedIn) location.href = keep('account.html'); else { say($('si-ok'), made.message); form.reset() }
    })
    const toReset = on => { show(form, !on); show(reset, on); show(seg, !on); head(on ? 'A new password.' : 'Sign in.', on ? 'Enter your email and I will send you a link to choose a new one.' : 'The same account you use in the app.'); say($('reset-ok'), '') }
    $('si-forgot').addEventListener('click', () => { $('r-email').value = $('s-email').value; toReset(true) })
    $('reset-back').addEventListener('click', () => toReset(false))
    guard(reset, null, async d => { if (!emailOk(d.email)) return; say($('reset-ok'), await api.reset(d)) })
    guard(fresh, $('new-err'), async d => { await api.changePassword(d.password); flag(true); location.href = keep('account.html') })
    if (location.hash === '#create') setMode('up')
  })()

  /* ── the account ── */
  if (page === 'account') (async () => {
    if (!(await api.signedIn())) return location.replace(keep('signin.html'))
    const KIND = { problem: 'Something broke', idea: 'An idea', felt: 'How it felt', error: 'Error' }
    const named = v => (window.versionName ? window.versionName(v) : v) || 'a later version'
    const status = r => r.status === 'fixed' ? `Fixed in ${named(r.fixed_in)}` : r.status === 'looking' ? 'Looking' : r.status === 'not_a_problem' ? 'Not a problem' : 'New'

    const me = await api.me()
    $('a-name').textContent = me.name || me.email.split('@')[0]
    $('a-role').textContent = me.role === 'dev' ? 'Developer' : 'Tester'
    $('p-name').value = me.name || ''
    $('p-email').textContent = me.email

    const list = $('a-reports')
    try {
      const reports = await api.reports()
      if (!reports.length) list.append(el('p', 'empty', 'Nothing sent yet. Inside the app, Feedback is at the bottom of the sidebar, or press Shift + Cmd + F.'))
      for (const r of reports) {
        const d = el('details', `report st-${r.status}`), s = el('summary')
        s.append(el('span', 'rkind', KIND[r.kind] ?? r.kind), el('span', 'rtext', r.body || '—'), el('span', 'rdate', day(r.created_at)), el('span', 'rstatus', status(r)))
        const body = el('div', 'rbody')
        if (r.screen) body.append(el('p', 'rmeta', `Screen: ${r.screen}`))
        body.append(el('p', '', r.body || '—'))
        if (r.expected) body.append(el('p', 'rmeta', 'What you expected'), el('p', '', r.expected))
        d.append(s, body); list.append(d)
      }
    } catch (err) { list.append(el('p', 'formerr', err.message)) }

    guard($('name-form'), null, async d => { await api.saveName(d.name.trim()); $('a-name').textContent = d.name.trim() || me.email.split('@')[0]; say($('name-ok'), 'Saved.') })
    guard($('pass-form'), $('pass-err'), async d => { say($('pass-ok'), ''); await api.changePassword(d.password); $('pass-form').reset(); say($('pass-ok'), 'Your password is changed.') })
    $('a-out').addEventListener('click', async () => { await api.signOut(); location.href = keep('signin.html') })

    /* the developer's part: who asked for a place, and the two things to do about each. Testers
       never see it, and the database refuses these calls from anyone who is not the developer. */
    if (me.role === 'dev') {
      show($('requests')); show($('nav-requests'))
      const box = $('a-requests')
      const letter = r => `mailto:${encodeURIComponent(r.email)}?subject=${encodeURIComponent('Your place in the La Tangoteca testing')}&body=${encodeURIComponent(`Hello ${r.name},\n\nYou are in. To create your account, open this page, choose "Create account", and use this same email address:\n\n${publicUrl('signin.html')}#create\n\nOnce you are signed in, your account has the download and everything else you need.\n\n`)}`
      // when the email to each person was opened, remembered in this browser only: a note for
      // Piero, not a record. It cannot know whether the email was really sent.
      const told = () => { try { return JSON.parse(store.getItem('tangoteca.told') ?? '{}') } catch { return {} } }
      const noteTold = id => { try { store.setItem('tangoteca.told', JSON.stringify({ ...told(), [id]: new Date().toISOString() })) } catch { /* a private window */ } }
      const draw = async () => {
        let rows
        try { rows = await api.requests() } catch (err) { box.replaceChildren(el('p', 'formerr', err.message)); return }
        box.replaceChildren()
        if (!rows.length) box.append(el('p', 'empty', 'Nobody has asked yet.'))
        for (const r of rows) {
          const card = el('div', `request st-${r.status}`), top = el('div', 'req-top')
          top.append(el('b', '', r.name), el('span', 'rdate', day(r.created_at)), el('span', 'rstatus', r.status === 'approved' ? 'Invited' : r.status === 'set_aside' ? 'Set aside' : 'New'))
          const acts = el('div', 'req-acts')
          // Approving and telling them is one press: the email opens as soon as the invite is in.
          // The message goes from Piero's own address, by his own hand; nothing is sent for him.
          const approve = el('button', 'btn small go', 'Approve and write to them'); approve.type = 'button'
          approve.addEventListener('click', async () => {
            approve.disabled = true
            try { await api.decide(r.id, true); noteTold(r.id); const go = el('a'); go.href = letter(r); document.body.append(go); go.click(); go.remove(); await draw() } catch (err) { approve.disabled = false; say($('req-err'), err.message) }
          })
          const write = el('a', 'btn small', 'Write to them again'); write.href = letter(r)
          write.addEventListener('click', () => { noteTold(r.id); setTimeout(draw, 300) })
          const aside = el('button', 'linkbtn', 'Set aside'); aside.type = 'button'; aside.disabled = r.status === 'set_aside'
          aside.addEventListener('click', async () => { try { await api.decide(r.id, false); await draw() } catch (err) { say($('req-err'), err.message) } })
          show(approve, r.status !== 'approved'); show(write, r.status === 'approved')
          if (r.status === 'approved') card.dataset.told = told()[r.id] ?? ''
          acts.append(approve, write, aside)
          card.append(top, el('p', 'req-mail', r.email))
          if (r.about) card.append(el('p', 'req-about', r.about))
          if (r.status === 'approved') card.append(el('p', 'req-told', told()[r.id] ? `Email opened on ${day(told()[r.id])}.` : 'Invited, but no email opened from this browser yet.'))
          card.append(acts); box.append(card)
        }
      }
      await draw()
    }

    // the side list marks the part on screen
    const links = [...document.querySelectorAll('.acct-nav a')].filter(a => !a.hidden), secs = links.map(a => document.querySelector(a.getAttribute('href')))
    const mark = () => { const y = scrollY + 140; let cur = 0; secs.forEach((s, i) => { if (s && s.offsetTop <= y) cur = i }); links.forEach((a, i) => a.classList.toggle('on', i === cur)) }
    addEventListener('scroll', mark, { passive: true }); mark()
  })()
})()
