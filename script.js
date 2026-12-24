(function () {
  // Чтобы включить Яндекс.Метрику (посещения, Вебвизор, цели кликов),
  // укажите здесь номер вашего счётчика, например: 98765432.
  const YANDEX_METRIKA_ID = null;
  const GITHUB_REPO = 'kerzhaev/picket302-app';
  const STATS_CACHE_KEY = 'picket302_gh_stats_v1';
  const STATS_CACHE_TTL_MS = 10 * 60 * 1000;

  function initYandexMetrika(counterId) {
    if (!counterId) {
      return;
    }
    (function (m, e, t, r, i, k, a) {
      m[i] = m[i] || function () { (m[i].a = m[i].a || []).push(arguments); };
      m[i].l = 1 * new Date();
      k = e.createElement(t);
      a = e.getElementsByTagName(t)[0];
      k.async = 1;
      k.src = r;
      a.parentNode.insertBefore(k, a);
    })(window, document, 'script', 'https://mc.yandex.ru/metrika/tag.js', 'ym');

    window.ym(counterId, 'init', {
      clickmap: true,
      trackLinks: true,
      accurateTrackBounce: true,
      webvisor: true,
    });
  }

  function trackGoal(goalName) {
    if (YANDEX_METRIKA_ID && typeof window.ym === 'function') {
      try {
        window.ym(YANDEX_METRIKA_ID, 'reachGoal', goalName);
      } catch {
        // Игнорируем сбой аналитики, чтобы не мешать пользователю.
      }
    }
  }

  function pluralizeRu(n, one, few, many) {
    const abs = Math.abs(n) % 100;
    const last = abs % 10;
    if (abs > 10 && abs < 20) return many;
    if (last > 1 && last < 5) return few;
    if (last === 1) return one;
    return many;
  }

  function applyStatsToDom(stats) {
    const counterWrap = document.getElementById('download-counter');
    const countEl = document.getElementById('download-count');
    const versionEl = document.getElementById('release-version');
    const sizeEl = document.getElementById('release-size');
    const issuesEl = document.getElementById('open-issues-count');

    if (counterWrap && countEl && typeof stats.downloads === 'number') {
      const word = pluralizeRu(stats.downloads, 'раз', 'раза', 'раз');
      countEl.textContent = `${stats.downloads} ${word}`;
      counterWrap.hidden = false;
    }
    if (versionEl && stats.latestVersion) {
      versionEl.textContent = stats.latestVersion.replace(/^v/i, '');
    }
    if (sizeEl && typeof stats.exeSizeMb === 'number' && stats.exeSizeMb > 0) {
      sizeEl.textContent = `${stats.exeSizeMb} МБ`;
    }
    if (issuesEl && typeof stats.openIssues === 'number') {
      issuesEl.textContent = String(stats.openIssues);
    }
  }

  async function loadGitHubStats() {
    try {
      const cachedRaw = sessionStorage.getItem(STATS_CACHE_KEY);
      if (cachedRaw) {
        const cached = JSON.parse(cachedRaw);
        if (cached && Date.now() - cached.savedAt < STATS_CACHE_TTL_MS) {
          applyStatsToDom(cached.data);
          return cached.data;
        }
      }
    } catch {
      // sessionStorage может быть недоступен в приватном режиме.
    }

    try {
      const [relResp, repoResp] = await Promise.all([
        fetch(`https://api.github.com/repos/${GITHUB_REPO}/releases`, {
          headers: { Accept: 'application/vnd.github+json' },
        }),
        fetch(`https://api.github.com/repos/${GITHUB_REPO}`, {
          headers: { Accept: 'application/vnd.github+json' },
        }),
      ]);

      let downloads = 0;
      let latestVersion = '';
      let exeSizeMb = 0;

      if (relResp.ok) {
        const releases = await relResp.json();
        if (Array.isArray(releases) && releases.length > 0) {
          latestVersion = releases[0].tag_name || '';
          for (const rel of releases) {
            if (!Array.isArray(rel.assets)) continue;
            for (const asset of rel.assets) {
              if (typeof asset.name === 'string' && /\.exe$/i.test(asset.name)) {
                downloads += Number(asset.download_count || 0);
                if (!exeSizeMb && typeof asset.size === 'number') {
                  exeSizeMb = Math.round(asset.size / (1024 * 1024));
                }
              }
            }
          }
        }
      }

      let openIssues = 0;
      if (repoResp.ok) {
        const repo = await repoResp.json();
        if (typeof repo.open_issues_count === 'number') {
          openIssues = repo.open_issues_count;
        }
      }

      const data = { downloads, latestVersion, exeSizeMb, openIssues };
      applyStatsToDom(data);

      try {
        sessionStorage.setItem(STATS_CACHE_KEY, JSON.stringify({ savedAt: Date.now(), data }));
      } catch {
        // Игнорируем переполнение/запрет sessionStorage.
      }
      return data;
    } catch {
      return null;
    }
  }

  initYandexMetrika(YANDEX_METRIKA_ID);
  const statsPromise = loadGitHubStats();

  // Отслеживание кликов по скачиванию + оптимистичное обновление счётчика
  document.querySelectorAll('.js-download-link').forEach((link) => {
    link.addEventListener('click', () => {
      trackGoal('download_click');
      statsPromise.then((stats) => {
        if (stats && typeof stats.downloads === 'number') {
          stats.downloads += 1;
          applyStatsToDom(stats);
        }
      });
    });
  });

  document.querySelectorAll('.js-feedback-link').forEach((link) => {
    link.addEventListener('click', () => trackGoal('feedback_open'));
  });

  const copyHashBtn = document.getElementById('copy-hash');
  if (copyHashBtn) {
    copyHashBtn.addEventListener('click', async () => {
      const hash = copyHashBtn.dataset.hash || '';
      trackGoal('copy_hash');
      try {
        await navigator.clipboard.writeText(hash);
        const orig = copyHashBtn.textContent;
        copyHashBtn.textContent = 'Скопировано';
        setTimeout(() => {
          copyHashBtn.textContent = orig;
        }, 1800);
      } catch {
        window.prompt('Скопируйте SHA-256 вручную:', hash);
      }
    });
  }

  const tabs = document.querySelectorAll('.tab-btn');
  const galleryImg = document.getElementById('gallery-image');
  const galleryCaption = document.getElementById('gallery-caption');

  tabs.forEach((btn) => {
    btn.addEventListener('click', () => {
      tabs.forEach((item) => {
        item.classList.remove('is-active');
        item.setAttribute('aria-selected', 'false');
      });
      btn.classList.add('is-active');
      btn.setAttribute('aria-selected', 'true');

      if (galleryImg && btn.dataset.img) {
        galleryImg.src = btn.dataset.img;
        galleryImg.alt = btn.textContent.trim();
      }
      if (galleryCaption && btn.dataset.caption) {
        galleryCaption.textContent = btn.dataset.caption;
      }
      trackGoal('gallery_tab');
    });
  });

  const lightbox = document.getElementById('lightbox');
  const lightboxImg = document.getElementById('lightbox-img');
  const lightboxCaption = document.getElementById('lightbox-caption');
  const lightboxClose = document.getElementById('lightbox-close');

  document.querySelectorAll('.zoomable').forEach((img) => {
    img.addEventListener('click', () => {
      if (!lightbox || !lightboxImg || !lightboxCaption) {
        return;
      }
      lightboxImg.src = img.getAttribute('src') || '';
      lightboxImg.alt = img.getAttribute('alt') || '';
      const fig = img.closest('figure');
      const cap = fig ? fig.querySelector('figcaption') : null;
      lightboxCaption.textContent = cap ? cap.textContent : img.getAttribute('alt') || '';
      lightbox.showModal();
    });
  });

  if (lightbox && lightboxClose) {
    lightboxClose.addEventListener('click', () => lightbox.close());
    lightbox.addEventListener('click', (event) => {
      if (event.target === lightbox) {
        lightbox.close();
      }
    });
  }

  const reportForm = document.getElementById('report-helper');
  const copyReportBtn = document.getElementById('copy-report');

  function buildReportMarkdown() {
    const title = (document.getElementById('rep-title')?.value || '').trim() || 'Замечание / предложение по Picket302';
    const os = (document.getElementById('rep-os')?.value || '').trim() || 'Windows';
    const printer = (document.getElementById('rep-printer')?.value || '').trim() || 'не указано';
    const body = (document.getElementById('rep-body')?.value || '').trim() || '(опишите детали здесь)';
    const version = (document.getElementById('release-version')?.textContent || '1.0.0-beta.1').trim();

    return {
      title,
      body: [
        '### Описание',
        body,
        '',
        '### Среда',
        `- Версия Picket302: ${version}`,
        `- ОС: ${os}`,
        `- Формат конверта / принтер: ${printer}`,
      ].join('\n'),
    };
  }

  if (reportForm) {
    reportForm.addEventListener('submit', (event) => {
      event.preventDefault();
      trackGoal('feedback_submit');
      const { title, body } = buildReportMarkdown();
      const url = new URL(`https://github.com/${GITHUB_REPO}/issues/new`);
      url.searchParams.set('title', title);
      url.searchParams.set('body', body);
      window.open(url.toString(), '_blank', 'noopener');
    });
  }

  if (copyReportBtn) {
    copyReportBtn.addEventListener('click', async () => {
      const { title, body } = buildReportMarkdown();
      const fullText = `${title}\n\n${body}`;
      try {
        await navigator.clipboard.writeText(fullText);
        const orig = copyReportBtn.textContent;
        copyReportBtn.textContent = 'Текст скопирован';
        setTimeout(() => {
          copyReportBtn.textContent = orig;
        }, 1800);
      } catch {
        window.prompt('Скопируйте текст описания:', fullText);
      }
    });
  }
})();
