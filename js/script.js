'use strict';

(() => {
  const $ = (selector, scope = document) => scope.querySelector(selector);
  const $$ = (selector, scope = document) => [...scope.querySelectorAll(selector)];

  const root = document.documentElement;
  const baseTitle = document.title;

  const topics = $$('.topic');
  const catalog = $('#catalog');
  const board = $('#catalog-board');
  const catalogEmpty = $('#catalog-empty');
  const topicView = $('#topic-view');
  const prevBtn = $('#prev-topic');
  const nextBtn = $('#next-topic');
  const search = $('#topic-search');
  const searchCount = $('#search-count');
  const groupFilter = $('#group-filter');
  const chapterStrip = $('#chapter-strip');
  const shellCrumb = $('#shell-crumb');

  const groups = [
    [1, 5, 'Основы'],
    [6, 9, 'Практика'],
    [10, 14, 'Типы данных'],
    [15, 21, 'Переменные и циклы'],
    [22, 24, 'Объекты Excel'],
  ];

  const groupIndex = (num) => groups.findIndex(([from, to]) => num >= from && num <= to);
  const groupOf = (num) => groups[groupIndex(num)][2];
  const pad = (num) => String(num).padStart(2, '0');

  const plural = (n) => {
    const m10 = n % 10;
    const m100 = n % 100;
    if (m10 === 1 && m100 !== 11) return 'тема';
    if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return 'темы';
    return 'тем';
  };

  const topicNum = (section) => Number(section.id.replace('tema-', ''));
  const topicTitle = (section) => $('h2', section).textContent.trim();

  const mediaLabels = (section) => {
    const labels = ['теория'];
    if ($('img[src*="scheme-"]', section)) labels.push('инфографика');
    else if ($('figure img', section)) labels.push('иллюстрация');
    if ($('.codeblock', section)) labels.push('код');
    if ($('video', section)) labels.push('видео');
    return labels;
  };

  /* ---------- Тема оформления ---------- */
  const themeToggle = $('#theme-toggle');
  const themeMeta = $('meta[name="theme-color"]');

  const syncTheme = () => {
    const dark = root.dataset.theme === 'dark';
    if (themeMeta) themeMeta.setAttribute('content', dark ? '#04101a' : '#0b5f86');
    if (themeToggle) {
      themeToggle.setAttribute('aria-pressed', String(dark));
      themeToggle.setAttribute('aria-label', dark ? 'Включить светлую тему' : 'Включить тёмную тему');
    }
  };

  try {
    const saved = localStorage.getItem('khan-vba-1.4-theme');
    if (saved === 'dark' || saved === 'light') root.dataset.theme = saved;
  } catch (error) { /* тема по умолчанию — светлая */ }
  syncTheme();

  themeToggle?.addEventListener('click', () => {
    root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
    try { localStorage.setItem('khan-vba-1.4-theme', root.dataset.theme); } catch (error) { /* игнорируем */ }
    syncTheme();
  });

  /* ---------- Плиточный каталог ---------- */
  const shelves = [];
  const tiles = [];

  groups.forEach(([from, to, label], index) => {
    const shelf = document.createElement('section');
    shelf.className = 'shelf';
    shelf.dataset.group = String(index);

    const head = document.createElement('header');
    head.className = 'shelf__head';

    const range = document.createElement('span');
    range.className = 'shelf__range';
    range.textContent = `${pad(from)}—${pad(to)}`;

    const heading = document.createElement('h2');
    heading.textContent = label;

    const count = document.createElement('span');
    count.className = 'shelf__count';
    const inGroup = topics.filter((section) => {
      const num = topicNum(section);
      return num >= from && num <= to;
    });
    count.textContent = `${inGroup.length} ${plural(inGroup.length)}`;

    head.append(range, heading, count);

    const grid = document.createElement('div');
    grid.className = 'shelf__grid';

    inGroup.forEach((section) => {
      const num = topicNum(section);
      const title = topicTitle(section);

      const tile = document.createElement('a');
      tile.className = 'tile';
      tile.href = `#${section.id}`;
      tile.dataset.title = `${num}. ${title}`.toLowerCase();

      const top = document.createElement('span');
      top.className = 'tile__top';

      const number = document.createElement('span');
      number.className = 'tile__num';
      number.textContent = pad(num);

      const arrow = document.createElement('span');
      arrow.className = 'tile__arrow';
      arrow.setAttribute('aria-hidden', 'true');
      arrow.textContent = '↗';

      if (num === 19) {
        tile.classList.add('is-mine');
        const badge = document.createElement('span');
        badge.className = 'tile__badge';
        badge.textContent = 'моя тема';
        top.append(number, badge, arrow);
      } else {
        top.append(number, arrow);
      }

      const tileTitle = document.createElement('span');
      tileTitle.className = 'tile__title';
      tileTitle.textContent = title;

      const meta = document.createElement('span');
      meta.className = 'tile__meta';
      meta.textContent = mediaLabels(section).join(' · ');

      tile.append(top, tileTitle, meta);
      grid.append(tile);
      tiles.push(tile);
    });

    shelf.append(head, grid);
    board.append(shelf);
    shelves.push(shelf);
  });

  /* ---------- Фильтры ---------- */
  let activeGroup = 'all';

  const filterButtons = [];

  const makeChip = (value, text) => {
    const chip = document.createElement('button');
    chip.type = 'button';
    chip.className = 'chip';
    chip.dataset.group = value;
    chip.setAttribute('aria-pressed', String(value === 'all'));
    chip.textContent = text;
    chip.addEventListener('click', () => {
      activeGroup = value;
      filterButtons.forEach((button) => {
        button.setAttribute('aria-pressed', String(button === chip));
      });
      filterCatalog();
    });
    filterButtons.push(chip);
    groupFilter.append(chip);
  };

  makeChip('all', `Все · ${topics.length}`);
  groups.forEach(([from, to, label], index) => {
    const count = topics.filter((section) => {
      const num = topicNum(section);
      return num >= from && num <= to;
    }).length;
    makeChip(String(index), `${label} · ${count}`);
  });

  const filterCatalog = () => {
    const query = search.value.trim().toLowerCase();
    let visible = 0;

    shelves.forEach((shelf, index) => {
      const groupMatch = activeGroup === 'all' || Number(activeGroup) === index;
      let groupVisible = 0;

      $$('.tile', shelf).forEach((tile) => {
        const match = groupMatch && (query === '' || tile.dataset.title.includes(query));
        tile.hidden = !match;
        if (match) groupVisible += 1;
      });

      shelf.hidden = groupVisible === 0;
      visible += groupVisible;
    });

    if (query === '' && activeGroup === 'all') {
      searchCount.textContent = `${topics.length} ${plural(topics.length)}`;
    } else if (query === '') {
      searchCount.textContent = `${visible} ${plural(visible)} в разделе`;
    } else {
      searchCount.textContent = `Найдено: ${visible} из ${topics.length}`;
    }

    catalogEmpty.hidden = visible !== 0;
  };

  search.addEventListener('input', filterCatalog);

  /* ---------- Полоса тем и панель темы ---------- */
  const chapters = topics.map((section) => {
    const num = topicNum(section);
    const title = topicTitle(section);

    const chapter = document.createElement('a');
    chapter.className = 'chapter';
    chapter.href = `#${section.id}`;
    chapter.dataset.num = String(num);
    chapter.textContent = pad(num);
    chapter.title = `Тема ${pad(num)} — ${title}`;
    chapter.setAttribute('aria-label', `Тема ${num}: ${title}`);
    if (num === 19) chapter.classList.add('is-mine');
    chapterStrip.append(chapter);
    return chapter;
  });

  const decorateTopicHeads = () => {
    topics.forEach((section) => {
      const num = topicNum(section);
      const head = $('.topic__head', section);
      if (!head || $('.cover__meta', head)) return;

      if (num === 19) section.classList.add('is-mine');

      const meta = document.createElement('div');
      meta.className = 'cover__meta';

      const group = document.createElement('span');
      group.className = 'cover__group';
      group.textContent = `Раздел ${pad(groupIndex(num) + 1)} · ${groupOf(num)}`;

      const pills = document.createElement('div');
      pills.className = 'cover__pills';
      mediaLabels(section).forEach((label) => {
        const pill = document.createElement('span');
        pill.textContent = label;
        pills.append(pill);
      });

      const student = document.createElement('p');
      student.className = 'cover__student';
      const name = document.createElement('strong');
      name.textContent = 'Хан Анастасия Евгеньевна';
      student.append(name, 'группа 2-ПВТ-25-2 · СРС 1.4');

      meta.append(group, pills, student);
      head.append(meta);
    });
  };

  decorateTopicHeads();

  /* Подписи столбцов для мобильных карточек таблиц */
  $$('.table').forEach((table) => {
    const headers = $$('thead th', table).map((th) => th.textContent.trim());
    $$('tbody tr', table).forEach((row) => {
      $$('td', row).forEach((cell, index) => {
        if (headers[index]) cell.dataset.label = headers[index];
      });
    });
  });

  /* ---------- Каталог / тема ---------- */
  let current = 0;

  const showCatalog = () => {
    topics.forEach((section) => section.classList.remove('is-active'));
    chapters.forEach((chapter) => {
      chapter.classList.remove('is-active');
      chapter.removeAttribute('aria-current');
    });
    catalog.hidden = false;
    topicView.hidden = true;
    current = 0;
    if (shellCrumb) shellCrumb.textContent = '24 темы';
    document.title = baseTitle;
  };

  const showTopic = (num) => {
    const section = topics.find((item) => topicNum(item) === num);
    if (!section) {
      showCatalog();
      return;
    }

    current = num;
    topics.forEach((item) => item.classList.toggle('is-active', item === section));
    catalog.hidden = true;
    topicView.hidden = false;

    if (shellCrumb) shellCrumb.textContent = `Тема ${pad(num)} / ${topics.length}`;

    chapters.forEach((chapter) => {
      const active = Number(chapter.dataset.num) === num;
      chapter.classList.toggle('is-active', active);
      if (active) {
        chapter.setAttribute('aria-current', 'page');
        const rect = chapter.getBoundingClientRect();
        const stripRect = chapterStrip.getBoundingClientRect();
        const delta = rect.left - stripRect.left - stripRect.width / 2 + rect.width / 2;
        chapterStrip.scrollTo({ left: chapterStrip.scrollLeft + delta, behavior: 'smooth' });
      } else {
        chapter.removeAttribute('aria-current');
      }
    });

    prevBtn.disabled = num === 1;
    nextBtn.disabled = num === topics.length;
    document.title = `${topicTitle(section)} — СРС 1.4 | Хан Анастасия`;
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const route = () => {
    const match = location.hash.match(/^#tema-(\d+)$/);
    if (match) {
      showTopic(Number(match[1]));
      return;
    }

    showCatalog();

    if (location.hash === '#catalog') {
      catalog.scrollIntoView({ block: 'start', behavior: 'auto' });
    } else if (location.hash === '#top') {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  };

  window.addEventListener('hashchange', route);
  route();

  prevBtn.addEventListener('click', () => {
    if (current > 1) location.hash = `#tema-${current - 1}`;
  });

  nextBtn.addEventListener('click', () => {
    if (current > 0 && current < topics.length) location.hash = `#tema-${current + 1}`;
  });

  document.addEventListener('keydown', (event) => {
    const target = event.target;
    const typing = target instanceof HTMLElement
      && (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName));

    if (event.key === '/' && !typing && !catalog.hidden) {
      event.preventDefault();
      search.focus();
      search.select();
    }
  });

  /* ---------- Увеличение иллюстраций ---------- */
  const modal = $('#img-modal');
  const modalImg = $('#modal-img');
  const modalCaption = $('#modal-caption');
  const modalClose = $('.modal__close', modal);
  let lastFocus = null;

  const openModal = (img, caption) => {
    modalImg.src = img.currentSrc || img.src;
    modalImg.alt = img.alt || '';
    modalCaption.textContent = caption || '';
    lastFocus = document.activeElement;
    modal.hidden = false;
    document.body.classList.add('is-locked');
    modalClose.focus();
  };

  const closeModal = () => {
    modal.hidden = true;
    document.body.classList.remove('is-locked');
    if (lastFocus) lastFocus.focus();
  };

  $$('.figure__zoom').forEach((button) => {
    button.addEventListener('click', () => {
      const img = $('img', button);
      const figure = button.closest('figure');
      const caption = $('figcaption', figure);
      if (img) openModal(img, caption ? caption.textContent.trim() : '');
    });
  });

  $$('[data-modal-close]', modal).forEach((item) => item.addEventListener('click', closeModal));

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !modal.hidden) closeModal();
  });

  /* ---------- Кнопка «наверх» ---------- */
  const toTop = $('#to-top');
  const topicNav = $('.topic-nav');
  let pagerVisible = false;

  const syncToTop = () => {
    const documentHeight = document.documentElement.scrollHeight;
    const atBottom = window.innerHeight + window.scrollY >= documentHeight - 90;
    toTop.hidden = window.scrollY < 600 || atBottom || pagerVisible;
  };

  if (topicNav && 'IntersectionObserver' in window) {
    new IntersectionObserver((entries) => {
      pagerVisible = entries[0].isIntersecting;
      syncToTop();
    }, { threshold: 0.12 }).observe(topicNav);
  }

  window.addEventListener('scroll', syncToTop, { passive: true });
  syncToTop();
  toTop.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
})();
