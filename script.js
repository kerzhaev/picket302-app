(function () {
  const copyHashBtn = document.getElementById('copy-hash');
  if (copyHashBtn) {
    copyHashBtn.addEventListener('click', async () => {
      const hash = copyHashBtn.dataset.hash || '';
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

    return {
      title,
      body: [
        '### Описание',
        body,
        '',
        '### Среда',
        `- Версия Picket302: 1.0.0-beta.1`,
        `- ОС: ${os}`,
        `- Формат конверта / принтер: ${printer}`,
      ].join('\n'),
    };
  }

  if (reportForm) {
    reportForm.addEventListener('submit', (event) => {
      event.preventDefault();
      const { title, body } = buildReportMarkdown();
      const url = new URL('https://github.com/kerzhaev/picket302-app/issues/new');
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
