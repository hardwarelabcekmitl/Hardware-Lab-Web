(function () {
  'use strict';

  const D = window.HWLAB;
  const STORE_KEY = 'hwlab-proto-me';
  const page = document.body.dataset.page;

  // ── Icons: one hand-drawn set, 24 grid, 1.75 stroke ──
  const SPRITE = `
  <svg xmlns="http://www.w3.org/2000/svg" width="0" height="0" style="position:absolute" aria-hidden="true">
    <symbol id="i-users" viewBox="0 0 24 24"><circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.6-3.6 3.2-5.5 6.5-5.5s5.9 1.9 6.5 5.5"/><circle cx="17.5" cy="9" r="2.5"/><path d="M17 14.6c2.4.2 4 1.7 4.5 4.4"/></symbol>
    <symbol id="i-user" viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M4 20.5c.8-4 3.9-6 8-6s7.2 2 8 6"/></symbol>
    <symbol id="i-layers" viewBox="0 0 24 24"><path d="M12 3 3 8l9 5 9-5-9-5Z"/><path d="m3 12.5 9 5 9-5"/><path d="m3 17 9 5 9-5"/></symbol>
    <symbol id="i-calendar" viewBox="0 0 24 24"><rect x="3.5" y="5" width="17" height="15.5" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/></symbol>
    <symbol id="i-image" viewBox="0 0 24 24"><rect x="3.5" y="4.5" width="17" height="15" rx="2"/><circle cx="9" cy="10" r="1.6"/><path d="m4 17.5 5-4.5 3.5 3 3-2.5 4.5 4"/></symbol>
    <symbol id="i-search" viewBox="0 0 24 24"><circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/></symbol>
    <symbol id="i-x" viewBox="0 0 24 24"><path d="m6 6 12 12M18 6 6 18"/></symbol>
    <symbol id="i-pencil" viewBox="0 0 24 24"><path d="M4 20h4L19.5 8.5a2.1 2.1 0 0 0-3-3L5 17v3Z"/><path d="m14.5 7.5 3 3"/></symbol>
    <symbol id="i-cap" viewBox="0 0 24 24"><path d="M2.5 9.5 12 5l9.5 4.5L12 14 2.5 9.5Z"/><path d="M6.5 11.6v4.2c1.4 1.5 3.3 2.2 5.5 2.2s4.1-.7 5.5-2.2v-4.2"/><path d="M21.5 9.5v5"/></symbol>
    <symbol id="i-heart" viewBox="0 0 24 24"><path d="M12 20s-7.5-4.6-7.5-10.3A4.2 4.2 0 0 1 12 7.2a4.2 4.2 0 0 1 7.5 2.5C19.5 15.4 12 20 12 20Z"/></symbol>
    <symbol id="i-check" viewBox="0 0 24 24"><path d="m5 12.5 4.5 4.5L19 7.5"/></symbol>
    <symbol id="i-sprout" viewBox="0 0 24 24"><path d="M12 20.5v-8.5"/><path d="M12 13c0-3.2-2.2-5.2-6.5-5.2 0 3.7 2.2 5.2 6.5 5.2Z"/><path d="M12 10.5c0-3.3 2.3-5.8 7-5.8 0 3.8-2.3 5.8-7 5.8Z"/></symbol>
    <symbol id="i-circle" viewBox="0 0 24 24"><circle cx="12" cy="12" r="7.5"/></symbol>
    <symbol id="i-chevron" viewBox="0 0 24 24"><path d="m6 9 6 6 6-6"/></symbol>
  </svg>`;
  document.body.insertAdjacentHTML('afterbegin', SPRITE);

  // ── Helpers ──
  const $ = (sel, root) => (root || document).querySelector(sel);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const icon = (id, cls) => `<svg class="icon${cls ? ' ' + cls : ''}" aria-hidden="true"><use href="#i-${id}"/></svg>`;
  const skillById = Object.fromEntries(D.skills.map((s) => [s.id, s]));
  const basics = D.skills.filter((s) => s.group === 'basic');
  const specials = D.skills.filter((s) => s.group === 'special');
  const level = (m, id) => m.skills[id] || 0;
  const teaches = (m) => D.skills.filter((s) => level(m, s.id) === 3);
  const wants = (m) => m.want.map((id) => skillById[id]).filter(Boolean);
  const basicsDone = (m) => basics.filter((s) => level(m, s.id) >= 2).length;
  // Thai nicknames can start with a leading vowel; the avatar shows the first consonant.
  const initial = (nick) => Array.from(nick.replace(/^[เแโใไ]/, ''))[0] || '?';
  const avatar = (m, cls) => `<span class="avatar${cls ? ' ' + cls : ''}" aria-hidden="true">${esc(initial(m.nick))}</span>`;
  const byNick = (a, b) => a.nick.localeCompare(b.nick, 'th');
  const params = new URLSearchParams(location.search);

  // The signed-in sample member can edit their own skills; edits last for the browser session.
  try {
    const saved = JSON.parse(sessionStorage.getItem(STORE_KEY) || 'null');
    const me = D.members.find((m) => m.id === D.me);
    if (saved && me) { me.skills = saved.skills; me.want = saved.want; }
  } catch (e) { /* storage unavailable: keep sample data */ }

  // One icon and one pill style per skill level.
  const LV = [
    { cls: 'none', icon: 'circle' },
    { cls: 'learning', icon: 'sprout' },
    { cls: 'can', icon: 'check' },
    { cls: 'teach', icon: 'cap' }
  ];
  const levelPill = (lv) => `<span class="lv lv--${LV[lv].cls}">${icon(LV[lv].icon, 'icon--sm')}${D.levels[lv]}</span>`;
  // Progress ring for "basics done", with the count next to it.
  const ring = (n, total, label) => `<span class="ring"><svg viewBox="0 0 24 24" aria-hidden="true"><circle class="ring__track" cx="12" cy="12" r="9"/>${n ? `<circle class="ring__bar" cx="12" cy="12" r="9" pathLength="100" stroke-dasharray="${Math.round(100 * n / total)} 100" transform="rotate(-90 12 12)"/>` : ''}</svg>${n}/${total}${label ? ` ${label}` : ''}</span>`;
  // Up to two chips, then how many more. The skill being filtered on leads.
  const chips = (all, kind, firstId, m) => {
    if (!all.length) return '<span class="dash">-</span>';
    const list = all.filter((s) => s.id === firstId).concat(all.filter((s) => s.id !== firstId));
    const shown = list.slice(0, 2).map((s) => `<span class="chip chip--${kind}">${esc(s.name)}</span>`).join('');
    const more = list.length > 2 ? `<a class="chip chip--more" href="member.html?id=${m.id}" aria-label="อีก ${list.length - 2} เรื่อง ดูทั้งหมดในโปรไฟล์ของ${esc(m.nick)}">+${list.length - 2}</a>` : '';
    return `<span class="chips">${shown}${more}</span>`;
  };

  // ── Members directory ──
  function initMembers() {
    const els = {
      q: $('#q'), year: $('#f-year'), track: $('#f-track'), skill: $('#f-skill'),
      relGroup: $('#rel-group'), rels: Array.from(document.querySelectorAll('input[name="rel"]')),
      rows: $('#rows'), count: $('#count'), foot: $('#foot'), empty: $('#empty'), tableWrap: $('#table-wrap'),
      gaps: $('#gaps'), form: $('#filters'), clear: $('#clear')
    };

    els.year.insertAdjacentHTML('beforeend', D.years.map((y) => `<option>${esc(y)}</option>`).join(''));
    els.track.insertAdjacentHTML('beforeend', D.trackGroups.map((g) => `<optgroup label="${esc(g.name)}">${g.tracks.map((t) => `<option>${esc(t)}</option>`).join('')}</optgroup>`).join('') + `<option>${esc(D.trackUnsure)}</option>`);
    const opts = (list) => list.map((s) => `<option value="${s.id}">${esc(s.name)}</option>`).join('');
    els.skill.insertAdjacentHTML('beforeend', `<optgroup label="พื้นฐาน">${opts(basics)}</optgroup><optgroup label="เฉพาะทาง">${opts(specials)}</optgroup>`);

    // Deep links: members.html?q=…&skill=…&rel=teach|can|want
    if (params.get('q')) els.q.value = params.get('q');
    if (skillById[params.get('skill')]) els.skill.value = params.get('skill');
    const rel0 = params.get('rel');
    if (rel0) els.rels.forEach((r) => { r.checked = r.value === rel0; });

    const relValue = () => (els.rels.find((r) => r.checked) || {}).value || 'teach';
    const matchesRel = (m, id, rel) => rel === 'teach' ? level(m, id) === 3 : rel === 'can' ? level(m, id) >= 2 : m.want.includes(id);

    function render() {
      const q = els.q.value.trim().toLowerCase();
      const year = els.year.value;
      const track = els.track.value;
      const skill = els.skill.value;
      const rel = relValue();
      els.relGroup.hidden = !skill;
      els.clear.hidden = !(q || year || track || skill);

      const list = D.members.filter((m) => {
        if (year && m.year !== year) return false;
        if (track && m.track !== track) return false;
        if (skill && !matchesRel(m, skill, rel)) return false;
        if (q) {
          const hay = [m.nick, m.track].concat(
            D.skills.filter((s) => level(m, s.id) >= 2 || m.want.includes(s.id)).map((s) => s.name)
          ).join(' ').toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      }).sort(byNick);

      els.rows.innerHTML = list.map((m) => `
        <tr>
          <td class="cell-who"><a class="who" href="member.html?id=${m.id}">${avatar(m)}<span><span class="who__name">${esc(m.nick)}</span><span class="who__meta"><span>${esc(m.year)}</span><span>${esc(m.track)}</span></span></span></a></td>
          <td class="cell-list"><span class="cell-ico ico-teach">${icon('cap', 'icon--sm')}<span class="visually-hidden">สอนได้</span></span>${chips(teaches(m), 'teach', skill, m)}</td>
          <td class="cell-list"><span class="cell-ico ico-want">${icon('heart', 'icon--sm')}<span class="visually-hidden">อยากเรียน</span></span>${chips(wants(m), 'want', skill, m)}</td>
          <td class="cell-basics">${ring(basicsDone(m), basics.length)}</td>
        </tr>`).join('');

      els.count.textContent = list.length;
      els.foot.textContent = `${list.length} จาก ${D.members.length} คน`;
      els.empty.hidden = list.length > 0;
      els.tableWrap.hidden = list.length === 0;
    }

    function renderGaps() {
      const rows = D.skills.map((s) => ({
        s,
        want: D.members.filter((m) => m.want.includes(s.id)).length,
        teach: D.members.filter((m) => level(m, s.id) === 3).length
      })).filter((r) => r.want > 0).sort((a, b) => (b.want - b.teach) - (a.want - a.teach) || b.want - a.want);
      const max = Math.max(1, ...rows.map((r) => Math.max(r.want, r.teach)));
      const bar = (n, kind) => `<span class="gap__row">${icon(kind === 'teach' ? 'cap' : 'heart', `icon--sm ico-${kind}`)}<span class="gap__bar gap__bar--${kind}"><i style="width:${(100 * n / max).toFixed(0)}%"></i></span><span class="gap__n">${n}</span></span>`;
      els.gaps.innerHTML = rows.map((r) => `
        <li><button class="gap" type="button" data-skill="${r.s.id}" aria-label="${esc(r.s.name)}: อยากเรียน ${r.want} คน สอนได้ ${r.teach} คน">
          <span class="gap__name">${esc(r.s.name)}</span>${bar(r.want, 'want')}${bar(r.teach, 'teach')}
        </button></li>`).join('');
    }

    els.form.addEventListener('input', render);
    els.form.addEventListener('reset', () => setTimeout(render, 0));
    els.form.addEventListener('submit', (e) => e.preventDefault());
    $('#clear-empty').addEventListener('click', () => els.form.reset());
    els.gaps.addEventListener('click', (e) => {
      const btn = e.target.closest('.gap');
      if (!btn) return;
      els.skill.value = btn.dataset.skill;
      els.rels.forEach((r) => { r.checked = r.value === 'want'; });
      render();
      els.skill.focus({ preventScroll: true });
    });

    renderGaps();
    render();
    // Coming back from a profile, the browser restores the filter fields after load; draw the list again to match them.
    window.addEventListener('pageshow', render);
  }

  // ── Member profile ──
  function initMember() {
    const root = $('#main');
    const m = D.members.find((x) => x.id === (params.get('id') || D.me));
    if (!m) {
      $('#nav-members').classList.add('is-active');
      root.innerHTML = `<section class="card"><div class="empty"><h3>ไม่เจอสมาชิกคนนี้</h3><p>ลิงก์อาจจะเก่า หรือคนนี้ไม่ได้อยู่ในรายชื่อแล้ว</p><a class="btn" href="members.html">กลับไปหน้ารายชื่อ</a></div></section>`;
      return;
    }
    const mine = m.id === D.me;
    document.title = `${m.nick} | HW LAB`;
    const nav = $(mine ? '#nav-me' : '#nav-members');
    nav.classList.add('is-active');
    if (mine) nav.setAttribute('aria-current', 'page');
    $('#rec-tab-name').textContent = m.nick;
    $('#rec-tab').hidden = false;

    const skillRow = (s) => `
      <li class="skill"><span>${esc(s.name)}</span><span class="skill__end">${m.want.includes(s.id) ? `<span class="wantmark" role="img" aria-label="อยากเรียน" title="อยากเรียน">${icon('heart', 'icon--sm')}</span>` : ''}${levelPill(level(m, s.id))}</span></li>`;
    const skillCard = (title, list) => `
      <section class="card">
        <div class="card__head"><h2>${title}</h2><span class="count">${list.length}</span></div>
        <ul class="skills">${list.map(skillRow).join('')}</ul>
      </section>`;
    const stat = (lv) => `<li class="stat"><span class="stat__ico${lv === 3 ? ' stat__ico--teach' : ''}">${icon(LV[lv].icon)}</span><span class="stat__txt"><b class="stat__n">${D.skills.filter((s) => level(m, s.id) === lv).length}</b><span class="stat__l">${D.levels[lv]}</span></span></li>`;

    const matches = () => {
      if (!m.want.length) {
        return `<p class="side__none">${mine ? 'ยังไม่ได้เลือกเรื่องที่อยากเรียน กดแก้ไขทักษะเพื่อเพิ่ม' : `${esc(m.nick)}ยังไม่ได้เลือกเรื่องที่อยากเรียน`}</p>`;
      }
      return wants(m).map((s) => {
        const people = D.members.filter((x) => x.id !== m.id && level(x, s.id) === 3).sort(byNick);
        const body = people.length
          ? `<ul class="people">${people.map((p) => `<li><a class="person" href="member.html?id=${p.id}">${avatar(p)}<span><span class="person__name">${esc(p.nick)}</span><span class="person__meta">${esc(p.year)} สาย ${esc(p.track)}</span></span></a></li>`).join('')}</ul>`
          : '<p class="side__none">ยังไม่มีใครสอนเรื่องนี้ได้</p>';
        return `<h3><span class="chip chip--want">${icon('heart', 'icon--sm')}${esc(s.name)}</span></h3>${body}`;
      }).join('');
    };

    function render() {
      root.innerHTML = `
        <div class="stack">
          <section class="card hero">
            <div class="hero__id">
              ${avatar(m, 'avatar--lg')}
              <div>
                <h1>${esc(m.nick)}</h1>
                <div class="chips"><span class="chip">${esc(m.year)}</span><span class="chip">${esc(m.track)}</span></div>
              </div>
            </div>
            ${ring(basicsDone(m), basics.length, 'พื้นฐาน')}
            ${mine ? `<button class="btn btn--primary" type="button" id="edit">${icon('pencil')}แก้ไขทักษะ</button>` : ''}
          </section>
          <div class="trio">
            <section class="card">
              <div class="card__head"><h2>ถามได้เรื่อง</h2></div>
              <p>${m.consult ? esc(m.consult) : '<span class="dash">ยังไม่ได้ใส่</span>'}</p>
            </section>
            <section class="card">
              <div class="card__head"><h2>ทักษะ</h2></div>
              <ul class="stats">${stat(3)}${stat(2)}${stat(1)}</ul>
            </section>
            <section class="card">
              <div class="card__head"><h2>อยากเรียน</h2></div>
              ${m.want.length ? `<div class="chips">${wants(m).map((s) => `<span class="chip chip--want">${icon('heart', 'icon--sm')}${esc(s.name)}</span>`).join('')}</div>` : '<p class="dash">ยังไม่ได้เลือก</p>'}
            </section>
          </div>
          <div class="duo">${skillCard('พื้นฐาน', basics)}${skillCard('เฉพาะทาง', specials)}</div>
        </div>
        <aside class="card side" aria-labelledby="match-title">
          <div class="card__head"><h2 id="match-title">ใครสอนได้บ้าง</h2></div>
          ${matches()}
        </aside>`;
      const edit = $('#edit');
      if (edit) edit.addEventListener('click', openDialog);
    }

    // Edit dialog: one row per skill, level as a segmented radio, plus "want to learn".
    const dlg = $('#edit-dialog');
    const body = $('#edit-body');
    const save = $('#edit-save');
    const editRow = (s) => `
      <div class="edit-row" role="group" aria-labelledby="lbl-${s.id}">
        <span class="edit-row__name" id="lbl-${s.id}">${esc(s.name)}</span>
        <div class="edit-row__controls">
          <span class="seg">${D.levels.map((l, i) => `<label class="seg__opt"><input type="radio" name="lv-${s.id}" value="${i}"${level(m, s.id) === i ? ' checked' : ''}><span>${l}</span></label>`).join('')}</span>
          <label class="check"><input type="checkbox" name="want-${s.id}"${m.want.includes(s.id) ? ' checked' : ''}>อยากเรียน</label>
        </div>
      </div>`;

    function openDialog() {
      body.innerHTML = `<p class="dialog__group">พื้นฐาน</p>${basics.map(editRow).join('')}<p class="dialog__group">เฉพาะทาง</p>${specials.map(editRow).join('')}`;
      save.removeAttribute('data-state');
      save.disabled = false;
      save.textContent = 'บันทึก';
      dlg.showModal();
      // First focus lands on the first skill's current level, not on the close button.
      const first = body.querySelector('input[type="radio"]:checked');
      if (first) first.focus();
    }

    $('#edit-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const form = new FormData(e.target);
      save.dataset.state = 'loading';
      save.disabled = true;
      save.textContent = 'กำลังบันทึก';
      // Stand-in for the network round trip the real app will make.
      setTimeout(() => {
        const skills = {};
        const want = [];
        D.skills.forEach((s) => {
          const lv = Number(form.get(`lv-${s.id}`) || 0);
          if (lv) skills[s.id] = lv;
          if (form.get(`want-${s.id}`)) want.push(s.id);
        });
        m.skills = skills;
        m.want = want;
        try { sessionStorage.setItem(STORE_KEY, JSON.stringify({ skills, want })); } catch (err) { /* keep in memory */ }
        dlg.close();
        render();
        const again = $('#edit');
        if (again) again.focus();
      }, 450);
    });
    // Closing is explicit (the close button, Cancel, or Esc) so a stray click outside cannot drop unsaved edits.
    document.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', () => dlg.close()));

    render();
    if (mine && params.get('edit') === '1') openDialog();
  }

  if (page === 'members') initMembers();
  if (page === 'member') initMember();
})();
