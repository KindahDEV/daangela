(function () {
  "use strict";

  /* Cada init va envuelto en safe(): si uno falla, el resto sigue funcionando */
  function safe(fn, name) {
    try { fn(); } catch (e) { console.warn("[" + name + "]", e); }
  }

  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  /* ---------- Menú móvil ---------- */
  function initNav() {
    var toggle = document.querySelector("[data-nav-toggle]");
    var nav = document.getElementById("main-nav");
    if (!toggle || !nav) return;

    function setOpen(open) {
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
      nav.classList.toggle("is-open", open);
      document.body.style.overflow = open ? "hidden" : "";
    }

    toggle.addEventListener("click", function () {
      setOpen(toggle.getAttribute("aria-expanded") !== "true");
    });
    nav.addEventListener("click", function (e) {
      if (e.target.closest("a")) setOpen(false);
    });
    window.addEventListener("keydown", function (e) {
      if (e.key === "Escape") setOpen(false);
    });
    window.matchMedia("(min-width: 1181px)").addEventListener("change", function (e) {
      if (e.matches) setOpen(false);
    });
  }

  /* ---------- Revelado al hacer scroll ---------- */
  function revealNow(el) {
    el.classList.add("is-visible");
  }

  function initReveals() {
    var items = Array.prototype.slice.call(document.querySelectorAll(".reveal"));
    if (!items.length) return;

    /* Stagger suave dentro de cada grupo */
    items.forEach(function (el, i) {
      var sibling = el.parentElement ? Array.prototype.indexOf.call(el.parentElement.children, el) : 0;
      el.style.setProperty("--d", Math.min(sibling, 4) * 0.08 + "s");
    });

    if (!("IntersectionObserver" in window)) {
      items.forEach(revealNow);
      return;
    }

    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          revealNow(entry.target);
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.01, rootMargin: "0px 0px -2% 0px" });

    items.forEach(function (el) { io.observe(el); });

    /* Red de seguridad: a los 6 s se muestra todo lo que ya está en pantalla */
    setTimeout(function () {
      items.forEach(function (el) {
        if (!el.classList.contains("is-visible") && el.getBoundingClientRect().top < window.innerHeight) {
          revealNow(el);
          io.unobserve(el);
        }
      });
    }, 6000);
    /* Y a los 12 s se muestra absolutamente todo */
    setTimeout(function () {
      items.forEach(revealNow);
    }, 12000);
  }

  /* ---------- Parallax (GSAP ScrollTrigger, suave: ±8 %) ---------- */
  function initParallax() {
    if (!(window.gsap && window.ScrollTrigger)) return;
    gsap.registerPlugin(ScrollTrigger);

    var heroImg = document.querySelector(".hero-media img");
    if (heroImg) {
      gsap.fromTo(heroImg, { yPercent: 0 }, {
        yPercent: -8,
        ease: "none",
        scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: 0.6 }
      });
    }

    document.querySelectorAll(".parallax img").forEach(function (img) {
      if (img === heroImg) return;
      gsap.fromTo(img, { yPercent: -5 }, {
        yPercent: 5,
        ease: "none",
        scrollTrigger: { trigger: img.parentElement, start: "top bottom", end: "bottom top", scrub: 0.6 }
      });
    });
  }

  /* ---------- Tarjetas con inclinación suave (solo puntero fino) ---------- */
  function initTilt() {
    if (!finePointer || reduced) return;
    document.querySelectorAll(".tilt").forEach(function (card) {
      card.addEventListener("pointermove", function (e) {
        var r = card.getBoundingClientRect();
        var px = (e.clientX - r.left) / r.width - 0.5;
        var py = (e.clientY - r.top) / r.height - 0.5;
        card.style.setProperty("--ry", (px * 5).toFixed(2) + "deg");
        card.style.setProperty("--rx", (-py * 5).toFixed(2) + "deg");
      });
      card.addEventListener("pointerleave", function () {
        card.style.setProperty("--rx", "0deg");
        card.style.setProperty("--ry", "0deg");
      });
    });
  }

  /* ---------- Galería con lightbox ---------- */
  function initLightbox() {
    var dialog = document.querySelector("[data-lightbox-dialog]");
    if (!dialog || typeof dialog.showModal !== "function") return;
    var img = dialog.querySelector("[data-lightbox-img]");
    var caption = dialog.querySelector("[data-lightbox-caption]");
    var closeBtn = dialog.querySelector("[data-lightbox-close]");

    document.querySelectorAll("[data-lightbox]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        img.src = btn.getAttribute("data-lightbox");
        img.alt = btn.querySelector("img") ? btn.querySelector("img").alt : "";
        caption.textContent = btn.getAttribute("data-caption") || "";
        dialog.showModal();
      });
    });

    closeBtn.addEventListener("click", function () { dialog.close(); });
    dialog.addEventListener("click", function (e) {
      if (e.target === dialog) dialog.close();
    });
    dialog.addEventListener("close", function () { img.removeAttribute("src"); });
  }

  /* ---------- Formulario de contacto (sin servidor: abre el correo) ---------- */
  function initContactForm() {
    var form = document.querySelector("[data-contact-form]");
    if (!form) return;
    var status = form.querySelector("[data-form-status]");

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!form.reportValidity()) return;

      var data = new FormData(form);
      var body = [
        "Name: " + data.get("name"),
        "E-Mail: " + data.get("email"),
        "Telefon: " + (data.get("phone") || "-"),
        "",
        data.get("message")
      ].join("\n");

      var href = "mailto:info@daangela.ch?subject=" +
        encodeURIComponent("Anfrage über die Website") +
        "&body=" + encodeURIComponent(body);

      window.location.href = href;
      status.textContent = "Vielen Dank für Ihre Anfrage! Falls sich Ihr E-Mail-Programm nicht öffnet, schreiben Sie uns direkt an info@daangela.ch.";
      form.reset();
    });
  }

  /* ---------- Arranque ---------- */
  function boot() {
    safe(initNav, "initNav");
    safe(initReveals, "initReveals");
    safe(initParallax, "initParallax");
    safe(initTilt, "initTilt");
    safe(initLightbox, "initLightbox");
    safe(initContactForm, "initContactForm");
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
