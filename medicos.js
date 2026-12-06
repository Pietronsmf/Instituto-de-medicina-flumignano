/* =========================================================
   Corpo Clínico render dos cards + modal do profissional
   Dados vêm de medicos-data.js (window.MEDICOS)
   ========================================================= */
(function () {
  "use strict";
  const grid = document.getElementById("teamAll");
  if (!grid || !window.MEDICOS) return;

  const WA = window.MEDICOS_WA || {};
  const ALL = window.MEDICOS.slice();

  // Ordem: os "featured" primeiro (na sua ordem); os demais em ordem alfabética,
  // ignorando o título "Dr./Dra./Prof."
  ALL.sort((a, b) => {
    const fa = a.featured || 0, fb = b.featured || 0;
    if (fa && fb) return fa - fb;
    if (fa) return -1;
    if (fb) return 1;
    const key = (n) => n.replace(/^(dra?|prof[aª]?)\.?\s+/i, "");
    return key(a.name).localeCompare(key(b.name), "pt", { sensitivity: "base" });
  });

  const cardHTML = (d, i) => {
    const avatar = d.img
      ? '<div class="doc__avatar"><img src="' + d.img + '" alt="' + d.name + '" loading="lazy" onerror="this.parentNode.textContent=\'' + d.initials + '\'"></div>'
      : '<div class="doc__avatar">' + d.initials + "</div>";
    return (
      '<article class="doc" role="button" tabindex="0" data-i="' + i + '" aria-label="Ver perfil de ' + d.name + '">' +
        '<div class="doc__media">' +
          avatar +
          '<span class="doc__zoom" aria-hidden="true"><span class="doc__zoom-t">Ver perfil</span><svg><use href="#i-arrow"/></svg></span>' +
        "</div>" +
        '<div class="doc__info">' +
          '<span class="doc__loc"><svg><use href="#i-pin"/></svg>' + d.unit + "</span>" +
          "<h3>" + d.name + "</h3>" +
          '<p class="spec">' + d.spec + "</p>" +
        "</div>" +
      "</article>"
    );
  };

  grid.innerHTML = ALL.map((d, i) => cardHTML(d, i)).join("");

  /* ---- Filtro por unidade + busca por nome/especialidade ---- */
  const filterBar = document.getElementById("teamFilter");
  const search = document.getElementById("teamSearch");
  const empty = document.getElementById("teamEmpty");
  const reset = document.getElementById("teamReset");
  const status = document.getElementById("teamStatus");
  // Normaliza para buscar sem acento: "zetola" encontra "Zétola"
  const norm = (s) => (s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();
  const cards = Array.from(grid.querySelectorAll(".doc"));
  const keys = ALL.map((d) => norm(d.name + " " + d.spec + " " + d.unit));
  let unit = "";
  let terms = [];

  const apply = () => {
    let shown = 0;
    cards.forEach((card, i) => {
      const ok = (!unit || ALL[i].unit === unit) && terms.every((t) => keys[i].indexOf(t) !== -1);
      card.hidden = !ok;
      if (ok) shown++;
    });
    if (empty) empty.hidden = shown > 0;
    if (status) status.textContent = shown + (shown === 1 ? " profissional encontrado" : " profissionais encontrados");
  };
  const setUnit = (u) => {
    unit = u || "";
    if (filterBar) filterBar.querySelectorAll(".seg__btn").forEach((b) =>
      b.setAttribute("aria-pressed", (b.getAttribute("data-unit") || "") === unit ? "true" : "false")
    );
    apply();
  };

  if (filterBar) {
    filterBar.querySelectorAll(".seg__btn").forEach((b) => {
      const u = b.getAttribute("data-unit");
      const n = b.querySelector(".seg__n");
      if (n) n.textContent = u ? ALL.filter((d) => d.unit === u).length : ALL.length;
    });
    filterBar.addEventListener("click", (e) => {
      const b = e.target.closest(".seg__btn");
      if (b) setUnit(b.getAttribute("data-unit"));
    });
  }
  if (search) {
    search.addEventListener("input", () => {
      terms = norm(search.value).split(/\s+/).filter(Boolean);
      apply();
    });
  }
  if (reset) {
    reset.addEventListener("click", () => {
      if (search) search.value = "";
      terms = [];
      setUnit("");
      if (search) search.focus();
    });
  }

  /* ---- Modal ---- */
  const modal = document.getElementById("docModal");
  if (!modal) return;
  const dm = {
    avatar: document.getElementById("dmAvatar"),
    name: document.getElementById("dmName"),
    spec: document.getElementById("dmSpec"),
    unit: document.getElementById("dmUnit"),
    bio: document.getElementById("dmBio"),
    wa: document.getElementById("dmWa"),
    ig: document.getElementById("dmIg"),
    email: document.getElementById("dmEmail"),
    more: document.getElementById("dmMore")
  };
  let lastFocus = null;

  const toggle = (el, on) => { if (el) el.style.display = on ? "" : "none"; };

  const openModal = (d) => {
    dm.name.textContent = d.name;
    dm.spec.textContent = d.spec;
    dm.unit.textContent = d.unit;
    dm.bio.textContent = d.bio;
    dm.avatar.innerHTML = d.img
      ? '<img src="' + d.img + '" alt="' + d.name + '" onerror="this.parentNode.textContent=\'' + d.initials + '\'">'
      : d.initials;
    // Contatos (esqueleto: Instagram/e-mail aparecem quando preenchidos em medicos-data.js)
    if (dm.wa) dm.wa.href = WA[d.unit] || WA["Rio de Janeiro"] || "#";
    if (dm.ig) { if (d.instagram) dm.ig.href = d.instagram; toggle(dm.ig, !!d.instagram); }
    if (dm.email) { if (d.email) dm.email.href = "mailto:" + d.email; toggle(dm.email, !!d.email); }
    if (dm.more) dm.more.href = "medico.html?id=" + encodeURIComponent(d.slug);
    modal.classList.add("open");
    document.body.classList.add("modal-open");
    const cls = modal.querySelector(".modal__close");
    if (cls) cls.focus();
  };
  const closeModal = () => {
    modal.classList.remove("open");
    document.body.classList.remove("modal-open");
    if (lastFocus) lastFocus.focus();
  };

  const handleActivate = (el) => {
    const i = +el.getAttribute("data-i");
    if (!isNaN(i) && ALL[i]) { lastFocus = el; openModal(ALL[i]); }
  };

  grid.addEventListener("click", (e) => {
    const card = e.target.closest(".doc");
    if (card) handleActivate(card);
  });
  grid.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      const card = e.target.closest(".doc");
      if (card) { e.preventDefault(); handleActivate(card); }
    }
  });

  modal.querySelectorAll("[data-close]").forEach((el) => el.addEventListener("click", closeModal));
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && modal.classList.contains("open")) closeModal();
  });
})();
