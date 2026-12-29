(() => {
  const byId = id => document.getElementById(id);
  const article = document.querySelector('article');
  const theme = byId('theme-toggle');
  function setTheme(value) {
    document.documentElement.dataset.theme = value;
    theme.setAttribute('aria-pressed', String(value === 'dark'));
    theme.textContent = value === 'dark' ? '☀' : '☾';
    theme.title = 'Switch to ' + (value === 'dark' ? 'light' : 'dark') + ' mode';
  }
  setTheme(document.documentElement.dataset.theme);
  theme.hidden = false;
  theme.onclick = () => {
    const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    try { localStorage.setItem('theme', next); } catch {}
  };

  // Hard Markdown breaks already include a newline. Keep soft verse breaks too.
  document.querySelectorAll('.play p > strong:first-child').forEach(cue => {
    if (!/^(HUMAN|LOGOS|MACHINE|CHORUS OF LIGHT|ALL)\b.*:$/.test(cue.textContent.trim())) return;
    const speech = cue.parentNode;
    speech.className = 'speech';
    speech.dataset.voice = cue.textContent.split(/\s/)[0].replace(':','');
    speech.querySelectorAll('br').forEach(br => {
      if (br.nextSibling?.textContent.startsWith('\n')) br.remove();
      else br.replaceWith('\n');
    });
    const first = cue.nextSibling;
    if (first?.nodeType === Node.TEXT_NODE) first.data = first.data.replace(/^\s+/, '');
  });
  document.querySelectorAll('.lyrics').forEach(lyrics => {
    const list = lyrics.previousElementSibling?.previousElementSibling;
    if (list?.tagName !== 'UL' || !list.querySelector('code')) return;
    const details = document.createElement('details');
    const summary = document.createElement('summary');
    summary.textContent = 'Music and visual prompts';
    const scene = list.previousElementSibling;
    if (scene?.tagName === 'H3') summary.setAttribute('aria-label', summary.textContent + ' · ' + scene.textContent);
    list.before(details);
    details.append(summary, list);
  });

  const bar = document.querySelector('.site-header');
  const panel = byId('panel'), toc = byId('toc'), menu = byId('menu');
  const headings = [...article.querySelectorAll('h1,h2,h3')].filter(h => !h.matches('.cover h3'));
  const links = headings.map((h, i) => {
    if (!h.id) h.id = 'section-' + i;
    h.tabIndex = -1;
    const link = document.createElement('a');
    link.href = '#' + encodeURIComponent(h.id);
    link.textContent = h.textContent;
    link.className = h.tagName.toLowerCase();
    link.addEventListener('click', e => {
      if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      panel.close();
      if (location.hash !== link.hash) location.hash = link.hash;
      h.focus({preventScroll:true});
      h.scrollIntoView();
      update();
    });
    toc.append(link);
    return link;
  });

  let active = -1;
  function update() {
    const doc = document.documentElement;
    const distance = doc.scrollHeight - innerHeight;
    const ratio = distance > 0 ? Math.max(0, Math.min(1, scrollY / distance)) : 0;
    byId('progress').style.transform = 'scaleX(' + ratio + ')';
    const line = bar.offsetHeight + 40;
    let current = 0;
    headings.forEach((h,i) => { if (h.getBoundingClientRect().top <= line) current = i; });
    // The final sections may be too short to reach the header.
    if (distance <= 0 || scrollY >= distance - 1) {
      const target = links.findIndex(a => a.hash === location.hash);
      const top = headings[target]?.getBoundingClientRect().top;
      if (top >= bar.offsetHeight && top < innerHeight) current = target;
      else if (distance > 0) current = links.length - 1;
    }
    if (current !== active && links[current]) {
      links[active]?.removeAttribute('aria-current');
      links[current].setAttribute('aria-current','location');
      active = current;
    }
  }
  const measure = () => {
    document.documentElement.style.setProperty('--header', bar.offsetHeight + 'px');
    update();
  };
  if (panel.showModal) {
    byId('pages').querySelectorAll('a').forEach(a => menu.append(a.cloneNode(true)));
    document.body.classList.add('enhanced');
    for (const [button, section] of [[byId('menu-toggle'),menu],[byId('toc-toggle'),toc]]) {
      button.hidden = false;
      button.onclick = () => {
        update();
        menu.hidden = section !== menu;
        toc.hidden = section !== toc;
        byId('panel-title').textContent = button.textContent;
        panel.showModal();
        section.querySelector('[aria-current]')?.scrollIntoView({block:'center'});
      };
    }
    byId('close').onclick = () => panel.close();
    panel.onclick = e => {
      const r = panel.getBoundingClientRect();
      if (e.target === panel && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)) panel.close();
    };
  }
  measure();
  if (window.ResizeObserver) new ResizeObserver(measure).observe(bar);
  window.addEventListener('resize',measure);
  window.addEventListener('scroll',update,{passive:true});
  window.addEventListener('hashchange', update);
  window.addEventListener('pageshow', update);
})();
