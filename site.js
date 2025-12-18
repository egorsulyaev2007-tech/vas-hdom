(() => {
  // Active nav (по имени файла)
  const current = (location.pathname.split("/").pop() || "index.html").toLowerCase();
  document.querySelectorAll(".nav a").forEach((a) => {
    const href = (a.getAttribute("href") || "").toLowerCase();
    if (!href) return;
    if (href === current) a.classList.add("active");
  });

  // Year
  document.querySelectorAll("[data-year]").forEach(el => {
    el.textContent = String(new Date().getFullYear());
  });

  // Формы (демо)
  document.querySelectorAll("form[data-form]").forEach((form) => {
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const out = form.querySelector("[data-status]");
      if (out) out.textContent = "Готово (демо). На хостинге подключим отправку на сервер.";
      form.reset();
    });
  });

  // ===== Lightbox (fullscreen) =====
  const lightbox = (() => {
    const root = document.createElement("div");
    root.className = "lightbox";
    root.innerHTML = `
      <div class="lb-inner" role="dialog" aria-modal="true" aria-label="Просмотр изображения">
        <div class="lb-top">
          <div class="lb-title" id="lbTitle">Фото</div>
          <div class="lb-counter" id="lbCounter">1 / 1</div>
          <button class="lb-close" type="button" aria-label="Закрыть">×</button>
        </div>
        <div class="lb-frame" id="lbFrame">
          <img class="lb-img" id="lbImg" alt="" />
          <button class="lb-nav lb-prev" type="button" aria-label="Предыдущее">‹</button>
          <button class="lb-nav lb-next" type="button" aria-label="Следующее">›</button>
        </div>
      </div>
    `;
    document.body.appendChild(root);

    const imgEl = root.querySelector("#lbImg");
    const titleEl = root.querySelector("#lbTitle");
    const counterEl = root.querySelector("#lbCounter");
    const closeBtn = root.querySelector(".lb-close");
    const prevBtn = root.querySelector(".lb-prev");
    const nextBtn = root.querySelector(".lb-next");
    const frame = root.querySelector("#lbFrame");

    let items = []; // {src, alt}
    let idx = 0;

    const clampIndex = (n) => (n + items.length) % items.length;

    function render() {
      if (!items.length) return;
      const it = items[idx];
      imgEl.src = it.src;
      imgEl.alt = it.alt || "";
      titleEl.textContent = it.alt || "Фото";
      counterEl.textContent = `${idx + 1} / ${items.length}`;
    }

    function open(newItems, startIndex) {
      items = newItems || [];
      if (!items.length) return;
      idx = Math.max(0, Math.min(items.length - 1, startIndex || 0));
      render();
      root.classList.add("is-open");
      document.body.style.overflow = "hidden";
    }

    function close() {
      root.classList.remove("is-open");
      document.body.style.overflow = "";
      imgEl.src = "";
      items = [];
      idx = 0;
    }

    function prev() { idx = clampIndex(idx - 1); render(); }
    function next() { idx = clampIndex(idx + 1); render(); }

    closeBtn.addEventListener("click", close);
    prevBtn.addEventListener("click", prev);
    nextBtn.addEventListener("click", next);

    // закрыть по клику на фон (не на контент)
    root.addEventListener("click", (e) => {
      if (e.target === root) close();
    });

    // клавиатура
    window.addEventListener("keydown", (e) => {
      if (!root.classList.contains("is-open")) return;
      if (e.key === "Escape") close();
      if (e.key === "ArrowLeft") prev();
      if (e.key === "ArrowRight") next();
    });

    // swipe внутри лайтбокса
    let down = false, sx = 0, dx = 0;
    frame.addEventListener("pointerdown", (e) => {
      down = true; sx = e.clientX; dx = 0;
      frame.setPointerCapture(e.pointerId);
    });
    frame.addEventListener("pointermove", (e) => {
      if (!down) return;
      dx = e.clientX - sx;
    });
    frame.addEventListener("pointerup", () => {
      if (!down) return;
      down = false;
      if (Math.abs(dx) > 55) (dx > 0 ? prev() : next());
    });
    frame.addEventListener("pointercancel", () => { down = false; });

    return { open, close };
  })();

  // ===== Carousel init (Projects) =====
  function initCarousel(root){
    const imgs = Array.from(root.querySelectorAll("img"));
    const prev = root.querySelector(".car-btn.prev");
    const next = root.querySelector(".car-btn.next");
    const dotsWrap = root.querySelector(".car-dots");

    if (!imgs.length) return;

    let i = 0;

    function render(){
      imgs.forEach((img, idx) => img.classList.toggle("is-active", idx === i));
      if (dotsWrap) {
        Array.from(dotsWrap.querySelectorAll(".car-dot")).forEach((d, idx) => {
          d.classList.toggle("is-active", idx === i);
        });
      }
    }

    function go(n){
      i = (n + imgs.length) % imgs.length;
      render();
    }

    // dots
    if (dotsWrap) {
      dotsWrap.innerHTML = "";
      imgs.forEach((_, idx) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "car-dot" + (idx === 0 ? " is-active" : "");
        b.setAttribute("aria-label", `Слайд ${idx + 1}`);
        b.addEventListener("click", (e) => { e.stopPropagation(); go(idx); });
        dotsWrap.appendChild(b);
      });
    }

    // стрелки — гарантированно кликаются
    prev?.addEventListener("click", (e) => { e.stopPropagation(); go(i - 1); });
    next?.addEventListener("click", (e) => { e.stopPropagation(); go(i + 1); });

    // открыть лайтбокс по клику по фото
    imgs.forEach((img, idx) => {
      img.addEventListener("click", (e) => {
        e.stopPropagation();
        const items = imgs.map(x => ({ src: x.getAttribute("src"), alt: x.getAttribute("alt") || "" }));
        lightbox.open(items, idx);
      });
    });

    // swipe (мышь/тач) по самой карусели
    let down = false, sx = 0, dx = 0;
    root.addEventListener("pointerdown", (e) => {
      // если клик по кнопке — не начинаем swipe
      if (e.target && e.target.closest && e.target.closest(".car-btn, .car-dots")) return;
      down = true; sx = e.clientX; dx = 0;
      root.setPointerCapture(e.pointerId);
    });
    root.addEventListener("pointermove", (e) => {
      if (!down) return;
      dx = e.clientX - sx;
    });
    root.addEventListener("pointerup", () => {
      if (!down) return;
      down = false;
      if (Math.abs(dx) > 45) go(dx > 0 ? i - 1 : i + 1);
    });
    root.addEventListener("pointercancel", () => { down = false; });

    // старт
    go(0);
  }

  document.querySelectorAll("[data-carousel]").forEach(initCarousel);
})();
