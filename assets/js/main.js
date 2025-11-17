// /assets/js/main.js
(() => {
  /*** 小ユーティリティ ***/
  const qs  = (s, el = document) => el.querySelector(s);
  const qa  = (s, el = document) => [...el.querySelectorAll(s)];
  const on  = (el, ev, fn, opt) => el && el.addEventListener(ev, fn, opt);
  const debounce = (fn, ms = 200) => {
    let t; return (...args) => { clearTimeout(t); t = setTimeout(() => fn(...args), ms); };
  };

  /*** 1) モバイルナビ開閉（ESC/外側クリックでクローズ） ***/
  const toggle = qs('.nav-toggle');
  const nav    = qs('#nav');
  if (toggle && nav) {
    const close = () => {
      toggle.setAttribute('aria-expanded', 'false');
      nav.style.display = 'none';
    };
    const open = () => {
      toggle.setAttribute('aria-expanded', 'true');
      nav.style.display = 'flex';            // モバイル時は縦積み、CSS側で自動
    };
    on(toggle, 'click', () => {
      const expanded = toggle.getAttribute('aria-expanded') === 'true';
      expanded ? close() : open();
    });
    // 外側クリックで閉じる
    on(document, 'click', (e) => {
      if (!nav.contains(e.target) && e.target !== toggle) {
        if (toggle.getAttribute('aria-expanded') === 'true') close();
      }
    });
    // ESCで閉じる
    on(document, 'keydown', (e) => { if (e.key === 'Escape') close(); });
    // ビューポート拡大でインラインdisplayをリセット（PC幅での表示崩れ防止）
    const mql = window.matchMedia('(min-width: 900px)');
    const sync = () => { nav.style.display = ''; toggle.setAttribute('aria-expanded', 'false'); };
    on(mql, 'change', sync);
  }

  /*** 2) 問い合わせフォーム：検証 + 下書き保存 ***/
  const form = qs('#contactForm');
  if (form) {
    // カスタムエラーメッセージ
    const messageFor = (input) => {
      if (input.validity.valueMissing) return 'この項目は必須です。';
      if (input.type === 'email' && input.validity.typeMismatch) return 'メールアドレスの形式で入力してください。';
      return '';
    };

    on(form, 'submit', (e) => {
      if (!form.checkValidity()) {
        e.preventDefault();
        // 最初の不正要素へスクロール＆フォーカス
        const invalid = form.querySelector(':invalid');
        if (invalid) {
          const msg = messageFor(invalid);
          invalid.setCustomValidity(msg);
          invalid.reportValidity();
          invalid.scrollIntoView({ behavior: 'smooth', block: 'center' });
          invalid.focus({ preventScroll: true });
        }
      } else {
        // 送信成功時は下書きをクリア（GET遷移前に実行）
        try { localStorage.removeItem('contactDraft'); } catch (_) {}
      }
    });

    // 入力の下書きを自動保存（ローカルのみ）
    const saveDraft = debounce(() => {
      try {
        const data = Object.fromEntries(new FormData(form).entries());
        localStorage.setItem('contactDraft', JSON.stringify(data));
      } catch (_) {}
    }, 300);
    on(form, 'input', saveDraft);

    // 下書きの復元
    try {
      const raw = localStorage.getItem('contactDraft');
      if (raw) {
        const data = JSON.parse(raw);
        Object.keys(data).forEach((k) => {
          const el = qs(`[name="${CSS.escape(k)}"]`, form);
          if (el) el.value = data[k];
        });
      }
    } catch (_) {}
  }

  /*** 3) ブログ一覧の簡易フィルタ（検索/カテゴリ/タグ） ***/
  const filters = qs('.filters');
  const listRoot = qs('.stack') || qs('.grid.cards'); // 一覧の親
  if (filters && listRoot) {
    const input   = qs('input[type="search"]', filters);
    const catSel  = qs('select[aria-label="カテゴリ"]', filters);
    const tagSel  = qs('select[aria-label="タグ"]', filters);
    const cards   = qa('.card', listRoot);

    const parseMeta = (el) => (qs('.meta', el)?.textContent || '').toLowerCase();
    const titleText = (el) => (qs('h2,h3', el)?.textContent || '').toLowerCase();
    const fullText  = (el) => el.textContent.toLowerCase();

    const apply = () => {
      const q   = (input?.value || '').trim().toLowerCase();
      const cat = (catSel?.value || 'All').toLowerCase();
      const tag = (tagSel?.value || 'All').toLowerCase();

      cards.forEach((card) => {
        const meta = parseMeta(card);
        const t    = titleText(card);
        const all  = fullText(card);

        // テキスト一致
        const okQ   = !q || all.includes(q) || t.includes(q);
        // メタ文字列からカテゴリ/タグを簡易判定（例: "・ #design" を拾う）
        const okCat = cat === 'all' || meta.includes(cat);
        const okTag = tag === 'all' || meta.includes(tag);

        const show = okQ && okCat && okTag;
        card.style.display = show ? '' : 'none';
      });
    };

    const run = debounce(apply, 80);
    on(input, 'input', run);
    on(catSel, 'change', apply);
    on(tagSel, 'change', apply);
  }

  /*** 4) アンカーのスムーズスクロール（同一ページ内リンク用） ***/
  on(document, 'click', (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a) return;
    const id = a.getAttribute('href').slice(1);
    const target = id && qs(`#${CSS.escape(id)}`);
    if (target) {
      e.preventDefault();
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      history.pushState(null, '', `#${id}`);
    }
  });
})();