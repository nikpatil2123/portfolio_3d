export class UIController {
  constructor(zones, worldSize) {
    this.zones = zones;
    this.worldSize = worldSize;
    this.overlayOpen = false;

    this.loadingScreen = document.getElementById("loading-screen");
    this.progressBar = document.getElementById("progress-bar");
    this.controlsHint = document.getElementById("controls-hint");
    this.zoneNameEl = document.getElementById("zone-name");
    this.zonePrompt = document.getElementById("zone-prompt");
    this.introText = document.getElementById("intro-text");

    this.overlay = document.getElementById("overlay");
    this.modal = this.overlay.querySelector(".modal");
    this.modalTitle = document.getElementById("modal-title");
    this.modalSubtitle = document.getElementById("modal-subtitle");
    this.modalContent = document.getElementById("modal-content");
    this.closeBtn = document.getElementById("close-overlay");

    this.mapCanvas = document.getElementById("mini-map");
    this.mapCtx = this.mapCanvas.getContext("2d");

    this.closeBtn.addEventListener("click", () => this.closeOverlay());
    this.overlay.addEventListener("click", (event) => {
      if (event.target === this.overlay) {
        this.closeOverlay();
      }
    });
  }

  setLoadingProgress(value) {
    this.progressBar.style.width = `${Math.max(0, Math.min(100, value))}%`;
  }

  finishLoading() {
    this.loadingScreen.classList.add("hidden");
    setTimeout(() => {
      this.loadingScreen.style.display = "none";
    }, 520);
  }

  setControlsHint(isMobile) {
    this.controlsHint.textContent = isMobile
      ? "D-Pad: Drive | ENTER: Open Zone | Tap outside card or ESC to close"
      : "Arrow Keys: Drive | E: Enter Zone | ESC: Close";
  }

  showIntroText(show) {
    this.introText.style.opacity = show ? "1" : "0";
  }

  showZoneName(name) {
    if (!name) {
      this.zoneNameEl.style.opacity = "0";
      this.zoneNameEl.textContent = "";
      return;
    }
    this.zoneNameEl.textContent = name;
    this.zoneNameEl.style.opacity = "1";
  }

  showPrompt(x, y) {
    this.zonePrompt.style.left = `${x}px`;
    this.zonePrompt.style.top = `${y}px`;
    this.zonePrompt.style.opacity = "1";
  }

  hidePrompt() {
    this.zonePrompt.style.opacity = "0";
  }

  renderZoneModal(zone) {
    this.modalTitle.textContent = zone.name;
    this.modalSubtitle.textContent = zone.subtitle;
    this.modal.style.borderColor = `${zone.accent}66`;
    this.modal.style.boxShadow = `0 25px 70px ${zone.accent}22`;

    if (zone.contentType === "cards") {
      const cards = zone.cards
        .map(
          (card) => `
          <article class="content-card">
            <h3 class="card-title">${card.title}</h3>
            <p class="card-meta">${card.meta}</p>
            <ul class="content-list">
              ${card.points.map((item) => `<li>${item}</li>`).join("")}
            </ul>
          </article>`
        )
        .join("");
      this.modalContent.innerHTML = `<div class="content-grid">${cards}</div>`;
      return;
    }

    const list = `<ul class="content-list">${zone.list.map((item) => `<li>${item}</li>`).join("")}</ul>`;

    if (zone.contentType === "contact") {
      const links = zone.links
        .map((link) => `<a href="${link.url}" target="_blank" rel="noopener noreferrer">${link.label}</a>`)
        .join("");
      this.modalContent.innerHTML = `${list}<div class="links">${links}</div>`;
      return;
    }

    this.modalContent.innerHTML = list;
  }

  openOverlay(zone) {
    this.renderZoneModal(zone);
    this.overlayOpen = true;
    this.overlay.classList.add("active");
    this.hidePrompt();
    this.showZoneName(zone.name);

    if (window.gsap) {
      window.gsap.killTweensOf(this.modal);
      window.gsap.fromTo(this.modal, { y: 52, opacity: 0 }, { y: 0, opacity: 1, duration: 0.42, ease: "power3.out" });
      window.gsap.fromTo(this.overlay, { opacity: 0 }, { opacity: 1, duration: 0.28, ease: "power2.out" });
    } else {
      this.modal.style.opacity = "1";
      this.modal.style.transform = "translateY(0)";
    }
  }

  closeOverlay() {
    if (!this.overlayOpen) {
      return;
    }

    const done = () => {
      this.overlay.classList.remove("active");
      this.overlayOpen = false;
    };

    if (window.gsap) {
      window.gsap.killTweensOf([this.modal, this.overlay]);
      window.gsap.to(this.modal, {
        y: 36,
        opacity: 0,
        duration: 0.25,
        ease: "power2.in"
      });
      window.gsap.to(this.overlay, {
        opacity: 0,
        duration: 0.24,
        ease: "power2.in",
        onComplete: done
      });
    } else {
      done();
    }
  }

  isOverlayOpen() {
    return this.overlayOpen;
  }

  showClassicView(onBack) {
    const el = document.getElementById("classic-view");
    el.classList.add("active");

    const sectionsHTML = this.zones.map((zone) => {
      let contentHTML = "";

      if (zone.contentType === "cards") {
        contentHTML = `<div class="content-grid">${zone.cards.map((card) => `
          <article class="content-card">
            <h3 class="card-title">${card.title}</h3>
            <p class="card-meta">${card.meta}</p>
            <ul class="content-list">
              ${card.points.map((p) => `<li>${p}</li>`).join("")}
            </ul>
          </article>`).join("")}</div>`;
      } else if (zone.contentType === "contact") {
        const list = `<ul class="content-list">${zone.list.map((item) => `<li>${item}</li>`).join("")}</ul>`;
        const links = zone.links.map((link) => `<a href="${link.url}" target="_blank" rel="noopener noreferrer">${link.label}</a>`).join("");
        contentHTML = `${list}<div class="links" style="margin-top:0.9rem">${links}</div>`;
      } else {
        contentHTML = `<ul class="content-list">${zone.list.map((item) => `<li>${item}</li>`).join("")}</ul>`;
      }

      return `
        <section class="cv-section">
          <div class="cv-sec-head">
            <span class="cv-sec-dot" style="background:${zone.accent}"></span>
            <span class="cv-sec-title">${zone.name}</span>
            <span class="cv-sec-sub">${zone.subtitle}</span>
          </div>
          ${contentHTML}
        </section>`;
    }).join("");

    el.innerHTML = `
      <header class="cv-header">
        <h1 class="cv-name">NIKHIL PATIL</h1>
        <p class="cv-title">Full Stack &amp; App Developer</p>
        <p class="cv-summary">Building modern web and mobile applications with React, Next.js, Node.js, and React Native. Currently interning at Parul University. Always open to new opportunities.</p>
        <button class="cv-back" id="cv-back-btn">Switch to 3D View</button>
      </header>
      <div class="cv-body">${sectionsHTML}</div>`;

    document.getElementById("cv-back-btn").addEventListener("click", () => {
      el.classList.remove("active");
      if (onBack) onBack();
    });
  }

  drawMiniMap(carPos, heading) {
    const ctx = this.mapCtx;
    const { width, height } = this.mapCanvas;

    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = "rgba(7, 13, 27, 0.86)";
    ctx.fillRect(0, 0, width, height);

    const scale = (Math.min(width, height) * 0.44) / this.worldSize;
    const cx = width * 0.5;
    const cy = height * 0.5;

    ctx.strokeStyle = "rgba(0, 255, 204, 0.18)";
    ctx.lineWidth = 1;
    for (let i = -2; i <= 2; i += 1) {
      ctx.beginPath();
      ctx.moveTo(0, cy + i * 26);
      ctx.lineTo(width, cy + i * 26);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(cx + i * 26, 0);
      ctx.lineTo(cx + i * 26, height);
      ctx.stroke();
    }

    this.zones.forEach((zone) => {
      const x = cx + zone.center.x * scale;
      const y = cy + zone.center.z * scale;
      ctx.beginPath();
      ctx.fillStyle = `${zone.accent}cc`;
      ctx.arc(x, y, 3.2, 0, Math.PI * 2);
      ctx.fill();
    });

    const px = cx + carPos.x * scale;
    const py = cy + carPos.z * scale;
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(-heading);
    ctx.fillStyle = "#f1ff4c";
    ctx.beginPath();
    ctx.moveTo(0, -6);
    ctx.lineTo(4.5, 5);
    ctx.lineTo(-4.5, 5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}
