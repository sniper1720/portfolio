(() => {
  "use strict";

  // System preference applies unless overridden. The override is stored in
  // the color-scheme meta content, which CSS :has() maps onto color-scheme.

  const colorMeta = document.querySelector('meta[name="color-scheme"]');
  const themeToggle = document.querySelector("[data-theme-toggle]");
  const themeLabel = document.querySelector("[data-theme-label]");
  const darkQuery = window.matchMedia("(prefers-color-scheme: dark)");

  function readStoredScheme() {
    try {
      return localStorage.getItem("color-scheme");
    } catch {
      return null;
    }
  }

  function storeScheme(value) {
    try {
      if (value) localStorage.setItem("color-scheme", value);
      else localStorage.removeItem("color-scheme");
    } catch {
      /* Storage can be blocked; the page still follows the system. */
    }
  }

  function renderedScheme() {
    return readStoredScheme() || (darkQuery.matches ? "dark" : "light");
  }

  function applyScheme() {
    const stored = readStoredScheme();
    colorMeta.content = stored || "light dark";

    const action = renderedScheme() === "dark" ? "light" : "dark";
    themeToggle.dataset.action = action;
    themeLabel.textContent = action === "dark" ? themeToggle.dataset.labelDark : themeToggle.dataset.labelLight;
  }

  const canOverrideTheme =
    CSS.supports("selector(:has(*))") && CSS.supports("color", "light-dark(#fff, #000)");

  if (themeToggle && themeLabel && colorMeta && canOverrideTheme) {
    themeToggle.hidden = false;
    applyScheme();

    function switchScheme() {
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (!document.startViewTransition || reduced) {
        applyScheme();
        return;
      }

      const transition = document.startViewTransition(applyScheme);
      transition.ready
        .then(() => {
          const rect = themeToggle.getBoundingClientRect();
          const x = rect.left + rect.width / 2;
          const y = rect.top + rect.height / 2;
          const radius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
          document.documentElement.animate(
            { clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
            { duration: 550, easing: "ease-in-out", pseudoElement: "::view-transition-new(root)" }
          );
        })
        .catch(() => {});
    }

    themeToggle.addEventListener("click", () => {
      const target = renderedScheme() === "dark" ? "light" : "dark";
      const system = darkQuery.matches ? "dark" : "light";
      storeScheme(target === system ? null : target);
      switchScheme();
    });

    darkQuery.addEventListener("change", applyScheme);
    window.addEventListener("storage", (event) => {
      if (event.key === "color-scheme") applyScheme();
    });
  }

  const copyButton = document.querySelector("[data-copy]");
  const copyLabel = copyButton?.querySelector("[data-copy-label]");
  const copyStatus = document.querySelector("[data-copy-status]");
  if (copyButton && copyLabel && copyStatus) {
    copyButton.hidden = false;
    const idleCopyLabel = copyLabel.textContent;
    let resetTimer;

    copyButton.addEventListener("click", async () => {
      const value = copyButton.dataset.copy;
      clearTimeout(resetTimer);

      try {
        await navigator.clipboard.writeText(value);
      } catch {
        copyStatus.textContent =
          copyButton.dataset.copyError || "Couldn't copy. Select the address instead.";
        resetTimer = setTimeout(() => {
          copyStatus.textContent = "";
        }, 3000);
        return;
      }

      copyLabel.textContent = copyButton.dataset.copyDone || "Copied";
      copyStatus.textContent = copyButton.dataset.copyStatusText || "Email address copied to the clipboard.";
      resetTimer = setTimeout(() => {
        copyLabel.textContent = idleCopyLabel;
        copyStatus.textContent = "";
      }, 2000);
    });
  }

  // Commands are fixed; input is only ever echoed as text.

  const terminal = document.querySelector("[data-terminal]");

  if (terminal) {
    terminal.closest(".shell-details")?.removeAttribute("hidden");
    const output = terminal.querySelector("[data-terminal-output]");
    const form = terminal.querySelector("[data-terminal-form]");
    const input = terminal.querySelector("#terminal-input");
    const history = [];
    let historyIndex = 0;

    function addLine(text, variant) {
      const line = document.createElement("p");
      line.className = "terminal__line" + (variant ? ` terminal__line--${variant}` : "");
      line.textContent = text;
      output.append(line);
      scroll();
    }

    function addLink(text, url) {
      const line = document.createElement("p");
      line.className = "terminal__line";
      const link = document.createElement("a");
      link.href = url;
      link.textContent = text;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      line.append(link);
      output.append(line);
      scroll();
    }

    function addArabic(text) {
      const line = document.createElement("p");
      line.className = "terminal__line";
      line.lang = "ar";
      line.dir = "rtl";
      line.textContent = text;
      output.append(line);
      scroll();
    }

    function scroll() {
      output.scrollTop = output.scrollHeight;
    }

    const commands = {
      help() {
        addLine("help      this list");
        addLine("whoami    the short version");
        addLine("ls        what is on this page");
        addLine("projects  things I build");
        addLine("blog      Linux-Tech&More");
        addLine("book      the book I wrote");
        addLine("contact   how to reach me");
        addLine("github    where the code lives");
        addLine("salam     try it");
        addLine("date      today, according to this machine");
        addLine("clear     wipe the screen");
        addLine("sudo, rm  dangerous ideas");
      },
      whoami() {
        addLine("Djalel Oukid (sniper1720)");
        addLine("Science teacher, microbial biotechnologist, Linux writer.");
      },
      ls() {
        addLine("teaching/   open-source/   writing/   studies/   book.pdf");
      },
      projects() {
        addLine("khushu   hyprltm-net   distro-conky-themes   elegant-sddm   mawaqit   ltmnight-sddm");
        addLink("github.com/sniper1720", "https://github.com/sniper1720");
      },
      blog() {
        addLink("linuxtechmore.com", "https://linuxtechmore.com");
        addLink("arabic.linuxtechmore.com", "https://arabic.linuxtechmore.com");
      },
      book() {
        addLine("Corona… The Whole Story (Arabic edition)");
        addLine("NoqtaBook, 2020 · ISBN 9789931788256");
      },
      contact() {
        addLine("contact@djaleloukid.com");
        addLink("linkedin.com/in/djaleloukid", "https://www.linkedin.com/in/djaleloukid");
      },
      github() {
        addLink("github.com/sniper1720", "https://github.com/sniper1720");
      },
      salam() {
        addArabic("وعليكم السلام ورحمة الله.");
        addLine("Welcome. Try help, or just send an email.", "dim");
      },
      date() {
        addLine(new Date().toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" }));
      },
      sudo() {
        addLine("sudo: no password needed to say hello.", "err");
      },
      rm() {
        addLine("Nice try. This page is printed on paper.", "err");
      },
      clear() {
        output.replaceChildren();
      },
      exit() {
        addLine("There is no exit. Scroll up instead.", "dim");
      },
    };

    function run(raw) {
      const command = raw.trim().toLowerCase();
      if (!command) return;

      history.push(raw.trim());
      historyIndex = history.length;

      const echo = document.createElement("p");
      echo.className = "terminal__line terminal__line--cmd";
      const prompt = document.createElement("span");
      prompt.className = "terminal__prompt";
      prompt.textContent = "$";
      echo.append(prompt, document.createTextNode(` ${raw.trim()}`));
      output.append(echo);

      const name = command.split(/\s+/)[0];
      const action = Object.hasOwn(commands, name) ? commands[name] : undefined;

      if (action) {
        action();
      } else {
        addLine(`command not found: ${name}. Type help.`, "err");
      }

      scroll();
    }

    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const value = input.value;
      input.value = "";
      run(value);
    });

    input.addEventListener("keydown", (event) => {
      if (event.key === "ArrowUp") {
        event.preventDefault();
        if (historyIndex > 0) {
          historyIndex -= 1;
          input.value = history[historyIndex];
        }
      } else if (event.key === "ArrowDown") {
        event.preventDefault();
        if (historyIndex < history.length - 1) {
          historyIndex += 1;
          input.value = history[historyIndex];
        } else {
          historyIndex = history.length;
          input.value = "";
        }
      } else if (event.key === "Escape") {
        input.value = "";
      }
    });

    terminal.addEventListener("click", (event) => {
      if (!event.target.closest("a") && !event.target.closest("input")) input.focus();
    });
  }

  const hero = document.querySelector(".hero");
  const portrait = document.querySelector(".portrait-card");
  const finePointer = window.matchMedia("(pointer: fine)");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  if (hero && portrait && finePointer.matches && !reducedMotion.matches) {
    let pendingFrame = 0;

    hero.addEventListener("pointermove", (event) => {
      if (pendingFrame) return;
      pendingFrame = requestAnimationFrame(() => {
        pendingFrame = 0;
        const heroRect = hero.getBoundingClientRect();
        hero.style.setProperty("--mx", `${event.clientX - heroRect.left}px`);
        hero.style.setProperty("--my", `${event.clientY - heroRect.top}px`);

        const rect = portrait.getBoundingClientRect();
        const dx = (event.clientX - (rect.left + rect.width / 2)) / rect.width;
        const dy = (event.clientY - (rect.top + rect.height / 2)) / rect.height;
        portrait.style.setProperty("--tilt-x", `${(dy * -3).toFixed(2)}deg`);
        portrait.style.setProperty("--tilt-y", `${(dx * 4).toFixed(2)}deg`);
      });
    });

    hero.addEventListener("pointerleave", () => {
      if (pendingFrame) {
        cancelAnimationFrame(pendingFrame);
        pendingFrame = 0;
      }
      portrait.style.setProperty("--tilt-x", "0deg");
      portrait.style.setProperty("--tilt-y", "0deg");
      hero.style.removeProperty("--mx");
      hero.style.removeProperty("--my");
    });
  }

  const navLinks = new Map();
  document.querySelectorAll('.site-nav a[href^="#"]').forEach((link) => {
    navLinks.set(link.hash.slice(1), link);
  });

  const watchedSections = [...navLinks.keys()]
    .map((id) => document.getElementById(id))
    .filter(Boolean);

  if (watchedSections.length) {
    const sectionObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          navLinks.forEach((link) => link.removeAttribute("aria-current"));
          navLinks.get(entry.target.id)?.setAttribute("aria-current", "location");
        }
      },
      { rootMargin: "-40% 0px -55% 0px" }
    );
    watchedSections.forEach((section) => sectionObserver.observe(section));
  }

  const revealTargets = document.querySelectorAll(
    ".section__head, .about__text, .facts, .toolkit__group, .timeline__item, " +
      ".project-card, .writing__feature, .book, .education__group, .cv-banner, " +
      ".contact__lead, .contact__email, .contact__links, .cv-section, .cv-item, " +
      ".cv-edu li, .cv-projects li"
  );

  if (revealTargets.length && !reducedMotion.matches) {
    const revealObserver = new IntersectionObserver(
      (entries) => {
        let step = 0;
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          entry.target.style.transitionDelay = `${Math.min(step, 5) * 70}ms`;
          step += 1;
          entry.target.classList.add("is-visible");
          revealObserver.unobserve(entry.target);
          setTimeout(() => {
            entry.target.style.transitionDelay = "";
          }, 1400);
        }
      },
      { rootMargin: "0px 0px -18% 0px", threshold: 0.12 }
    );

    revealTargets.forEach((target) => {
      target.classList.add("js-reveal");
      revealObserver.observe(target);
    });
  }
  document.querySelectorAll("[data-year]").forEach((element) => {
    element.textContent = String(new Date().getFullYear());
  });
})();
