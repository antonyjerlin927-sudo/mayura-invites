// carousel


"use strict";

const AUTOPLAY_MS = 6000;
const TRACK_MS = 1100;

const clamp = (value, min, max) =>
  Math.min(Math.max(value, min), max);

const pad = (number) => String(number).padStart(2, "0");

class AuroraCarousel {
  constructor(root) {
    this.root = root;
    this.track = root.querySelector(".carousel__track");
    this.realSlides = Array.from(this.track.querySelectorAll(".slide"));
    this.count = this.realSlides.length;

    if (!this.count) return;

    this.position = 1;
    this.index = 0;
    this.width = 0;
    this.isAnimating = false;
    this.dragging = false;
    this.pointerId = null;
    this.dragStartX = 0;
    this.baseX = 0;
    this.moved = false;
    this.velocity = 0;
    this.lastMoveX = 0;
    this.lastMoveT = 0;
    this.suppressClick = false;
    this.hovered = false;
    this.elapsed = 0;
    this.lastFrame = null;
    this.wheelLock = 0;
    this.safetyTimer = null;
    this.dotBtns = [];
    this.reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    this.init();
  }

  init() {
    this.buildClones();
    this.buildDots();
    this.splitTitles();

    this.counterCurrent = this.root.querySelector("#counterCurrent");
    this.counterTotal = this.root.querySelector("#counterTotal");
    this.live = this.root.querySelector("#liveRegion");

    this.counterTotal.textContent = pad(this.count);

    this.measure();
    this.bindEvents();

    this.root.classList.add("is-next");
    this.setActive();
    this.updateUi();
    this.setTransform(-this.position * this.width, false);

    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        this.root.classList.add("is-ready");
      });
    });

    requestAnimationFrame((time) => {
      this.lastFrame = time;
      requestAnimationFrame(this.loop);
    });
  }

  buildClones() {
    const firstClone = this.realSlides[0].cloneNode(true);
    const lastClone = this.realSlides[this.count - 1].cloneNode(true);

    [firstClone, lastClone].forEach((clone) => {
      clone.setAttribute("aria-hidden", "true");
      clone.dataset.clone = "true";
    });

    this.track.appendChild(firstClone);
    this.track.insertBefore(lastClone, this.realSlides[0]);

    this.slides = Array.from(this.track.children);
  }

  buildDots() {
    const wrap = this.root.querySelector("#dots");

    this.realSlides.forEach((slide, index) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "dot-btn";
      button.setAttribute("aria-label", `Go to slide ${index + 1}`);

      const dot = document.createElement("span");
      dot.className = "dot";

      button.appendChild(dot);
      button.addEventListener("click", () => this.goToDot(index));

      wrap.appendChild(button);
      this.dotBtns.push(button);
    });
  }

  splitTitles() {
    this.titles = [];

    this.track.querySelectorAll(".slide__title").forEach((title) => {
      const full = title.textContent.replace(/\s+/g, " ").trim();
      title.setAttribute("aria-label", full);
      title.textContent = "";

      full.split(" ").forEach((word, wordIndex, words) => {
        const wordWrap = document.createElement("span");
        wordWrap.className = "w";
        wordWrap.setAttribute("aria-hidden", "true");

        [...word].forEach((character) => {
          const letter = document.createElement("span");
          letter.className = "c";
          letter.textContent = character;
          letter.style.setProperty("--d", this.letterIndex++);
          wordWrap.appendChild(letter);
        });

        title.appendChild(wordWrap);

        if (wordIndex < words.length - 1) {
          title.appendChild(document.createTextNode(" "));
        }
      });

      if (!title.closest(".slide").dataset.clone) {
        this.titles.push(full);
      }
    });
  }

  measure() {
    this.width = this.root.clientWidth;
  }

  bindEvents() {
    this.root.addEventListener("pointerdown", (event) =>
      this.onPointerDown(event)
    );

    this.root.addEventListener("pointermove", (event) =>
      this.onPointerMove(event)
    );

    this.root.addEventListener("pointerup", (event) =>
      this.onPointerUp(event)
    );

    this.root.addEventListener("pointercancel", (event) =>
      this.onPointerUp(event, true)
    );

    this.root.addEventListener("dragstart", (event) =>
      event.preventDefault()
    );

    this.root.addEventListener(
      "click",
      (event) => {
        if (this.suppressClick) {
          event.preventDefault();
          event.stopPropagation();
          this.suppressClick = false;
        }
      },
      true
    );

    this.root.addEventListener("pointerenter", (event) => {
      if (event.pointerType === "mouse") this.hovered = true;
    });

    this.root.addEventListener("pointerleave", (event) => {
      if (event.pointerType === "mouse") this.hovered = false;
    });

    this.root.querySelector("#prevBtn").addEventListener("click", () =>
      this.prev()
    );

    this.root.querySelector("#nextBtn").addEventListener("click", () =>
      this.next()
    );

    this.keyHandler = (event) => {
      if (!this.root.matches(":hover") && document.activeElement !== this.root) {
        return;
      }

      if (event.key === "ArrowRight") {
        event.preventDefault();
        this.next();
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        this.prev();
      }
    };

    window.addEventListener("keydown", this.keyHandler);

    this.root.addEventListener(
      "wheel",
      (event) => this.onWheel(event),
      { passive: true }
    );

    let resizeTimer;

    window.addEventListener("resize", () => {
      clearTimeout(resizeTimer);

      resizeTimer = setTimeout(() => {
        this.measure();
        this.setTransform(-this.position * this.width, false);
      }, 150);
    });

    this.track.addEventListener("transitionend", (event) => {
      if (
        event.target === this.track &&
        event.propertyName === "transform"
      ) {
        this.onSettled();
      }
    });
  }

  goTo(position, direction) {
    if (this.isAnimating || this.dragging) return;

    position = clamp(position, 0, this.count + 1);
    if (position === this.position) return;

    this.isAnimating = true;

    this.root.classList.toggle("is-next", direction >= 0);
    this.root.classList.toggle("is-prev", direction < 0);

    this.position = position;
    this.index = ((position - 1) % this.count + this.count) % this.count;

    this.setActive();
    this.updateUi();

    this.elapsed = 0;
    this.setTransform(-position * this.width, true);
    this.armSafety();
  }

  next() {
    this.goTo(this.position + 1, 1);
  }

  prev() {
    this.goTo(this.position - 1, -1);
  }

  goToDot(index) {
    if (this.isAnimating || this.dragging || index === this.index) return;

    let target = index + 1;
    let direction = index > this.index ? 1 : -1;

    if (index === 0 && this.index === this.count - 1) {
      target = this.count + 1;
      direction = 1;
    } else if (index === this.count - 1 && this.index === 0) {
      target = 0;
      direction = -1;
    }

    this.goTo(target, direction);
  }

  onSettled() {
    if (!this.isAnimating) return;

    clearTimeout(this.safetyTimer);
    this.isAnimating = false;

    if (this.position === 0) {
      this.jumpTo(this.count);
    } else if (this.position === this.count + 1) {
      this.jumpTo(1);
    }
  }

  jumpTo(position) {
    this.position = position;
    this.index = position - 1;

    this.setActive();
    this.updateUi();
    this.setTransform(-position * this.width, false);
  }

  settleBack() {
    this.isAnimating = true;
    this.setTransform(-this.position * this.width, true);
    this.armSafety();
  }

  interrupt() {
    clearTimeout(this.safetyTimer);

    let x = -this.position * this.width;
    const transform = getComputedStyle(this.track).transform;

    if (transform && transform !== "none") {
      try {
        x = new DOMMatrixReadOnly(transform).m41;
      } catch (_) {}
    }

    let position = clamp(
      Math.round(-x / this.width),
      0,
      this.count + 1
    );

    let currentX = -position * this.width;

    if (position === 0) {
      position = this.count;
      currentX = -position * this.width;
    } else if (position === this.count + 1) {
      position = 1;
      currentX = -position * this.width;
    }

    this.position = position;
    this.index = position - 1;
    this.isAnimating = false;

    this.setActive();
    this.updateUi();
    this.setTransform(currentX, false);
  }

  armSafety() {
    clearTimeout(this.safetyTimer);
    this.safetyTimer = setTimeout(
      () => this.onSettled(),
      TRACK_MS + 150
    );
  }

  setTransform(x, animate) {
    if (animate) {
      this.track.classList.remove("no-transition");
    } else {
      this.track.classList.add("no-transition");
    }

    this.track.style.transform = `translate3d(${x}px, 0, 0)`;
  }

  setActive() {
    this.slides.forEach((slide, index) => {
      slide.classList.toggle("is-active", index === this.position);
    });
  }

  updateUi() {
    this.dotBtns.forEach((button, index) => {
      button.classList.toggle("is-active", index === this.index);

      if (index === this.index) {
        button.setAttribute("aria-current", "true");
      } else {
        button.removeAttribute("aria-current");
      }
    });

    this.counterCurrent.textContent = pad(this.index + 1);
    this.counterCurrent.classList.remove("is-tick");
    void this.counterCurrent.offsetWidth;
    this.counterCurrent.classList.add("is-tick");

    this.root.style.setProperty(
      "--accent",
      this.realSlides[this.index].dataset.accent || "#4de7d7"
    );

    this.live.textContent =
      `Slide ${this.index + 1} of ${this.count}: ${this.titles[this.index]}`;
  }

  onPointerDown(event) {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    if (event.target.closest(".arrow, .dot-btn, a")) return;

    if (this.isAnimating) this.interrupt();

    this.dragging = true;
    this.pointerId = event.pointerId;
    this.root.classList.add("is-dragging");

    try {
      this.root.setPointerCapture(event.pointerId);
    } catch (_) {}

    this.dragStartX = event.clientX;
    this.baseX = -this.position * this.width;
    this.moved = false;
    this.velocity = 0;
    this.lastMoveX = event.clientX;
    this.lastMoveT = performance.now();
  }

  onPointerMove(event) {
    if (!this.dragging || event.pointerId !== this.pointerId) return;

    const deltaX = event.clientX - this.dragStartX;

    if (Math.abs(deltaX) > 6) this.moved = true;

    const now = performance.now();
    const deltaTime = now - this.lastMoveT;

    if (deltaTime > 0) {
      this.velocity = (event.clientX - this.lastMoveX) / deltaTime;
      this.lastMoveX = event.clientX;
      this.lastMoveT = now;
    }

    this.setTransform(this.baseX + deltaX, false);
  }

  onPointerUp(event, cancelled = false) {
    if (!this.dragging || event.pointerId !== this.pointerId) return;

    this.dragging = false;
    this.pointerId = null;
    this.root.classList.remove("is-dragging");

    try {
      this.root.releasePointerCapture(event.pointerId);
    } catch (_) {}

    const deltaX = event.clientX - this.dragStartX;
    let step = 0;

    if (!cancelled) {
      if (deltaX < -this.width * 0.16 || this.velocity < -0.55) {
        step = 1;
      } else if (
        deltaX > this.width * 0.16 ||
        this.velocity > 0.55
      ) {
        step = -1;
      }
    }

    this.suppressClick = this.moved;

    if (step !== 0) {
      this.goTo(this.position + step, step > 0 ? 1 : -1);
    } else {
      this.settleBack();
    }
  }

  onWheel(event) {
    const now = performance.now();

    if (now < this.wheelLock || this.dragging || this.isAnimating) return;

    const delta =
      Math.abs(event.deltaX) > Math.abs(event.deltaY)
        ? event.deltaX
        : event.deltaY;

    if (Math.abs(delta) < 24) return;

    this.wheelLock = now + 1000;

    if (delta > 0) this.next();
    else this.prev();
  }

  loop = (now) => {
    const deltaTime = Math.min(now - this.lastFrame, 100);
    this.lastFrame = now;

    if (
      !this.reducedMotion &&
      !this.hovered &&
      !this.dragging &&
      !this.isAnimating &&
      !document.hidden
    ) {
      this.elapsed += deltaTime;

      if (this.elapsed >= AUTOPLAY_MS) {
        this.elapsed = 0;
        this.next();
      }
    }

    this.root.style.setProperty(
      "--progress",
      Math.min(this.elapsed / AUTOPLAY_MS, 1).toFixed(4)
    );

    requestAnimationFrame(this.loop);
  };
}

document.addEventListener("DOMContentLoaded", () => {
  document.querySelectorAll(".aurora-carousel").forEach((root) => {
    if (root.querySelector(".carousel__track .slide")) {
      new AuroraCarousel(root);
    }
  });
});

// about


document.addEventListener("DOMContentLoaded", function () {

    const root = document.getElementById("invitation-3d");

    if (!root) return;

    const dragContainer = root.querySelector("#drag-container");
    const spinContainer = root.querySelector("#spin-container");
    const ground = root.querySelector("#ground");

    if (!dragContainer || !spinContainer || !ground) return;

    const images = spinContainer.querySelectorAll("img");

    if (images.length === 0) return;

    // SETTINGS
    let radius = 240;
    let autoRotate = true;
    let rotateSpeed = 25;

    let imgWidth = 120;
    let imgHeight = 170;

    let tX = 0;
    let tY = 10;

    let startX = 0;
    let startY = 0;

    let desX = 0;
    let desY = 0;

    let timer = null;
    let isDragging = false;

    // RESPONSIVE SIZE
    function updateRadius() {

        if (window.innerWidth <= 480) {

            radius = 150;
            imgWidth = 80;
            imgHeight = 120;

        } else if (window.innerWidth <= 768) {

            radius = 190;
            imgWidth = 95;
            imgHeight = 140;

        } else {

            radius = 240;
            imgWidth = 120;
            imgHeight = 170;

        }

        spinContainer.style.width = imgWidth + "px";
        spinContainer.style.height = imgHeight + "px";

        ground.style.width = radius * 3 + "px";
        ground.style.height = radius * 3 + "px";

        images.forEach(function (img) {

            img.style.width = imgWidth + "px";
            img.style.height = imgHeight + "px";

        });

        arrangeImages();

    }

    // ARRANGE IMAGES IN CIRCLE
    function arrangeImages() {

        images.forEach(function (img, index) {

            let angle = index * (360 / images.length);

            img.style.transform =
                "rotateY(" + angle + "deg) translateZ(" + radius + "px)";

            img.style.transition = "transform 1s";

        });

    }

    // AUTO ROTATION
    function startAutoRotate() {

        if (!autoRotate) return;

        spinContainer.style.animation =
            "invitationSpin " + rotateSpeed + "s infinite linear";

        spinContainer.style.animationPlayState = "running";

    }

    // STOP ROTATION
    function stopAutoRotate() {

        spinContainer.style.animationPlayState = "paused";

    }

    // RESUME ROTATION
    function resumeAutoRotate() {

        if (autoRotate) {

            spinContainer.style.animationPlayState = "running";

        }

    }

    // APPLY DRAG TRANSFORM
    function applyTransform() {

        tY = Math.max(0, Math.min(180, tY));

        dragContainer.style.transform =
            "rotateX(" + (-tY) + "deg) rotateY(" + tX + "deg)";

    }

    // POINTER DOWN
    dragContainer.addEventListener("pointerdown", function (e) {

        if (e.target.closest("a, button, video")) return;

        isDragging = true;

        clearInterval(timer);

        startX = e.clientX;
        startY = e.clientY;

        desX = 0;
        desY = 0;

        stopAutoRotate();

        dragContainer.setPointerCapture(e.pointerId);

    });

    // POINTER MOVE
    dragContainer.addEventListener("pointermove", function (e) {

        if (!isDragging) return;

        let newX = e.clientX;
        let newY = e.clientY;

        desX = newX - startX;
        desY = newY - startY;

        tX += desX * 0.1;
        tY += desY * 0.1;

        applyTransform();

        startX = newX;
        startY = newY;

    });

    // POINTER UP
    function stopDragging() {

        if (!isDragging) return;

        isDragging = false;

        clearInterval(timer);

        timer = setInterval(function () {

            desX *= 0.95;
            desY *= 0.95;

            tX += desX * 0.1;
            tY += desY * 0.1;

            applyTransform();

            if (
                Math.abs(desX) < 0.5 &&
                Math.abs(desY) < 0.5
            ) {

                clearInterval(timer);

                resumeAutoRotate();

            }

        }, 17);

    }

    dragContainer.addEventListener("pointerup", stopDragging);

    dragContainer.addEventListener("pointercancel", stopDragging);

    dragContainer.addEventListener("lostpointercapture", stopDragging);

    // INITIALIZE
    updateRadius();

    startAutoRotate();

    // WINDOW RESIZE
    window.addEventListener("resize", updateRadius);

});

// invitation


document.addEventListener("DOMContentLoaded", function () {

    const cards = document.querySelectorAll(".mi-card");

    if (!cards.length) return;

    // Scroll animation support
    if (!("IntersectionObserver" in window)) {
        return;
    }

    cards.forEach(function (card, index) {
        card.classList.add("mi-hidden");
        card.style.transitionDelay = (index % 3) * 120 + "ms";
    });

    const observer = new IntersectionObserver(
        function (entries, observer) {

            entries.forEach(function (entry) {

                if (entry.isIntersecting) {

                    entry.target.classList.add("mi-show");
                    entry.target.classList.remove("mi-hidden");

                    observer.unobserve(entry.target);

                }

            });

        },
        {
            threshold: 0.15
        }
    );

    cards.forEach(function (card) {
        observer.observe(card);
    });

});

// gallery

document.addEventListener("DOMContentLoaded", () => {

    const carousel = document.querySelector(".invitation-carousel");

    if (!carousel) return;

    const stage = carousel.querySelector("#invitationStage");

    const slides = Array.from(
        stage.querySelectorAll(".invitation-slide")
    );

    const counter = carousel.querySelector(".invitation-counter");

    const prev = carousel.querySelector(".inv-prev");
    const next = carousel.querySelector(".inv-next");

    const modal = document.querySelector("#invitationModal");

    const envelope = document.querySelector("#envelope");

    const revealButton = document.querySelector("#revealButton");

    const revealedInvitation = document.querySelector("#revealedInvitation");

    const revealedImage = document.querySelector("#revealedImage");

    const revealedTitle = document.querySelector("#revealedTitle");

    const revealedMessage = document.querySelector("#revealedMessage");

    const closeButton = modal.querySelector(".modal-close");

    const revealClose = modal.querySelector(".reveal-close");

    const backdrop = modal.querySelector(".modal-backdrop");


    if (slides.length === 0) return;


    // ==============================
    // INVITATION DETAILS
    // ==============================

    const invitationMessages = {

        "WEDDING": {
            title: "Forever Begins Here",
            message: "Two hearts, one beautiful journey. Join us as we celebrate a lifetime of love and happiness."
        },

        "BIRTHDAY": {
            title: "A Day Full of Joy",
            message: "A little cake, a lot of laughter, and memories to last forever. Let's celebrate this special day together!"
        },

        "BABY SHOWER": {
            title: "A Little Miracle",
            message: "Tiny hands and tiny feet, a precious little one we can't wait to meet. Join us for this beautiful celebration."
        },

        "ENGAGEMENT": {
            title: "Two Hearts, One Promise",
            message: "A beautiful beginning to our forever. We would love to share this special moment with you."
        },

        "HOUSEWARMING": {
            title: "Our New Beginning",
            message: "A new home, a new chapter, and beautiful memories waiting to be made. Celebrate our new beginning with us."
        },

        "BAPTISM": {
            title: "A Blessing from Above",
            message: "With love and gratitude, we invite you to celebrate this precious blessing and special day with our family."
        },

        "ANNIVERSARY": {
            title: "Love, Always and Forever",
            message: "Another year of love, laughter, and beautiful memories. Join us as we celebrate our journey together."
        }

    };


    // ==============================
    // CAROUSEL SETTINGS
    // ==============================

    let activeIndex = Math.min(3, slides.length - 1);

    let startX = 0;

    let selectedSlide = null;


    // ==============================
    // RENDER CAROUSEL
    // ==============================

    function renderCarousel() {

        const total = slides.length;

        slides.forEach((slide, index) => {

            let distance = index - activeIndex;

            // Circular positioning

            if (distance > total / 2) {

                distance -= total;

            } else if (distance < -total / 2) {

                distance += total;

            }

            slide.className = "invitation-slide";

            if (Math.abs(distance) > 3) {

                slide.classList.add("hidden");

                slide.setAttribute("aria-hidden", "true");

                return;

            }

            slide.setAttribute("aria-hidden", "false");

            if (distance === 0) {

                slide.classList.add("pos-0");

            } else if (distance < 0) {

                slide.classList.add(`pos-neg-${Math.abs(distance)}`);

            } else {

                slide.classList.add(`pos-${distance}`);

            }

        });


        counter.textContent =
            `Invitation ${activeIndex + 1} of ${total}`;

    }


    // ==============================
    // NEXT / PREVIOUS
    // ==============================

    function goToSlide(index) {

        activeIndex = (index + slides.length) % slides.length;

        renderCarousel();

    }


    prev.addEventListener("click", () => {

        goToSlide(activeIndex - 1);

    });


    next.addEventListener("click", () => {

        goToSlide(activeIndex + 1);

    });


    // ==============================
    // OPEN ENVELOPE
    // ==============================

    slides.forEach((slide) => {

        const envelopeButton = slide.querySelector(".envelope-button");

        envelopeButton.addEventListener("click", () => {

            selectedSlide = slide;

            // Reset envelope animation

            envelope.classList.remove("open");

            revealedInvitation.classList.remove("active");

            revealedImage.src = "";

            // Show modal

            modal.classList.add("active");

            document.body.style.overflow = "hidden";

        });

    });


    // ==============================
    // REVEAL INVITATION
    // ==============================

    revealButton.addEventListener("click", () => {

        if (!selectedSlide) return;

        // Open envelope animation

        envelope.classList.add("open");

        // Get selected invitation image

        const image = selectedSlide.querySelector("img");

        const category = selectedSlide.querySelector(
            ".invitation-category"
        ).textContent.trim();

        // Get invitation text

        const details = invitationMessages[category] || {

            title: "A Beautiful Celebration",

            message: "Every special moment deserves a beautiful invitation."

        };


        // Reveal image

        revealedImage.src = image.src;

        revealedImage.alt = image.alt;

        revealedTitle.textContent = details.title;

        revealedMessage.textContent = details.message;


        // Hide envelope and reveal invitation

        setTimeout(() => {

            envelope.style.display = "none";

            revealedInvitation.classList.add("active");

        }, 700);

    });


    // ==============================
    // CLOSE MODAL
    // ==============================

    function closeModal() {

        modal.classList.remove("active");

        document.body.style.overflow = "";

        // Reset after closing

        setTimeout(() => {

            envelope.style.display = "block";

            envelope.classList.remove("open");

            revealedInvitation.classList.remove("active");

            selectedSlide = null;

        }, 400);

    }


    closeButton.addEventListener("click", closeModal);

    revealClose.addEventListener("click", closeModal);

    backdrop.addEventListener("click", closeModal);


    // ==============================
    // KEYBOARD NAVIGATION
    // ==============================

    document.addEventListener("keydown", (event) => {

        if (event.key === "Escape") {

            closeModal();

        }

        if (modal.classList.contains("active")) return;

        if (event.altKey || event.ctrlKey || event.metaKey) return;

        const tag = event.target.tagName;

        if (
            ["INPUT", "TEXTAREA", "SELECT"].includes(tag) ||
            event.target.isContentEditable
        ) {
            return;
        }

        if (event.key === "ArrowLeft") {

            goToSlide(activeIndex - 1);

        } else if (event.key === "ArrowRight") {

            goToSlide(activeIndex + 1);

        }

    });


    // ==============================
    // MOBILE SWIPE
    // ==============================

    stage.addEventListener("touchstart", (event) => {

        startX = event.changedTouches[0].clientX;

    }, { passive: true });


    stage.addEventListener("touchend", (event) => {

        const endX = event.changedTouches[0].clientX;

        const delta = endX - startX;

        if (Math.abs(delta) > 50) {

            goToSlide(
                activeIndex + (delta < 0 ? 1 : -1)
            );

        }

    }, { passive: true });


    // ==============================
    // INITIALIZE
    // ==============================

    renderCarousel();

});

// createinvitation

document.addEventListener("DOMContentLoaded", function () {

    /* ================= SCROLL REVEAL ================= */

    const showcaseSections = document.querySelectorAll(".mayura-showcase");

    if ("IntersectionObserver" in window) {

        const showcaseObserver = new IntersectionObserver(function (entries, observer) {

            entries.forEach(function (entry) {

                if (entry.isIntersecting) {
                    entry.target.classList.add("mayura-visible");
                    observer.unobserve(entry.target);
                }

            });

        }, {
            threshold: 0.15
        });

        showcaseSections.forEach(function (section) {
            showcaseObserver.observe(section);
        });

    } else {

        showcaseSections.forEach(function (section) {
            section.classList.add("mayura-visible");
        });

    }


    /* ================= OPTION BUTTONS ================= */

    document.querySelectorAll(".mayura-showcase").forEach(function (section) {

        const options = section.querySelectorAll(".mayura-option");

        options.forEach(function (option) {

            option.addEventListener("click", function () {

                options.forEach(function (item) {
                    item.classList.remove("active");
                });

                option.classList.add("active");

                const selectedTheme = option.dataset.theme;

                section.dataset.selectedTheme = selectedTheme;

                /* Preview animation */
                const mainCard = section.querySelector(".preview-main");

                mainCard.classList.remove("mayura-card-change");

                void mainCard.offsetWidth;

                mainCard.classList.add("mayura-card-change");

            });

        });

    });


    /* ================= CUSTOMIZE BUTTONS ================= */

    document.querySelectorAll(".mayura-showcase-btn").forEach(function (button) {

        button.addEventListener("click", function (event) {

            event.preventDefault();

            const section = button.closest(".mayura-showcase");
            const activeOption = section.querySelector(".mayura-option.active");

            const category = section.id.replace("-invitations", "");
            const theme = activeOption ? activeOption.dataset.theme : "Classic";

            const nextPage =
                "next.html?category=" +
                encodeURIComponent(category) +
                "&theme=" +
                encodeURIComponent(theme);

            window.location.href = nextPage;

        });

    });

});


const weddingButtons = document.querySelectorAll(
    ".wedding-theme-btn, .wedding-explore-themes button"
);

weddingButtons.forEach(button => {

    button.addEventListener("click", function () {

        const parent = this.parentElement;

        parent.querySelectorAll("button").forEach(btn => {
            btn.classList.remove("active");
        });

        this.classList.add("active");

    });

});





// contact

document.addEventListener("DOMContentLoaded", function () {

    const section = document.querySelector(".mayura-custom-form");

    if (!section) return;

    // Animation starts when section enters screen
    function startAnimation() {

        section.classList.add("play-animation");

        setTimeout(function () {
            section.classList.add("show-form");
        }, 2000);

    }

    if ("IntersectionObserver" in window) {

        const observer = new IntersectionObserver(function (entries) {

            entries.forEach(function (entry) {

                if (entry.isIntersecting) {
                    startAnimation();
                    observer.disconnect();
                }

            });

        }, { threshold: 0.1 });

        observer.observe(section);

    } else {
        startAnimation();
    }


    // Form submit
    const form = document.getElementById("mayuraInvitationForm");
    const success = document.getElementById("mayuraFormSuccess");

    if (form && success) {

        form.addEventListener("submit", function (event) {

            event.preventDefault();

            success.classList.add("show");
            success.textContent =
                "Thank you! Your invitation details are ready.";

            form.reset();

        });

    }

});
function showAlert(event) {
    event.preventDefault();
    alert("Register Sucessfully !");
}


// wedding
// Choose Wedding Invitation
gallery.querySelectorAll(".wedding-choose").forEach(function (button) {

    button.addEventListener("click", function () {

        const card = this.closest(".wedding-card");

        const selectedInvitation = {
            name: card.dataset.name,
            price: card.dataset.price,
            image: card.querySelector("img").getAttribute("src")
        };

        localStorage.setItem(
            "selectedWedding",
            JSON.stringify(selectedInvitation)
        );

        window.location.href = "weddingform.html";

    });

});

// birthday
document.addEventListener("DOMContentLoaded", function () {

    const gallery = document.querySelector(".mayura-birthday-gallery");

    if (!gallery) return;

    const searchInput = gallery.querySelector("#birthdaySearch");
    const themeFilter = gallery.querySelector("#birthdayTheme");
    const colorFilter = gallery.querySelector("#birthdayColor");
    const ageFilter = gallery.querySelector("#birthdayAge");
    const formatFilter = gallery.querySelector("#birthdayFormat");
    const priceFilter = gallery.querySelector("#birthdayPrice");
    const sortFilter = gallery.querySelector("#birthdaySort");
    const resetButton = gallery.querySelector("#birthdayReset");

    const cardGrid = gallery.querySelector("#birthdayCardGrid");
    const resultCount = gallery.querySelector("#birthdayResultCount");
    const noResults = gallery.querySelector("#birthdayNoResults");

    const cards = Array.from(cardGrid.querySelectorAll(".birthday-card"));

    function filterCards() {

        const searchText = searchInput.value.trim().toLowerCase();
        const selectedTheme = themeFilter.value;
        const selectedColor = colorFilter.value;
        const selectedAge = ageFilter.value;
        const selectedFormat = formatFilter.value;
        const selectedPrice = priceFilter.value;

        let visibleCards = [];

        cards.forEach(function (card) {

            const name = card.dataset.name.toLowerCase();
            const theme = card.dataset.theme;
            const color = card.dataset.color;
            const age = card.dataset.age;
            const format = card.dataset.format;
            const price = Number(card.dataset.price);

            const matchesSearch =
                name.includes(searchText) ||
                theme.includes(searchText) ||
                color.includes(searchText) ||
                age.includes(searchText);

            const matchesTheme =
                selectedTheme === "" || theme === selectedTheme;

            const matchesColor =
                selectedColor === "" || color === selectedColor;

            const matchesAge =
                selectedAge === "" || age === selectedAge;

            const matchesFormat =
                selectedFormat === "" || format === selectedFormat;

            let matchesPrice = true;

            if (selectedPrice === "budget") {
                matchesPrice = price < 500;
            } else if (selectedPrice === "standard") {
                matchesPrice = price >= 500 && price < 1000;
            } else if (selectedPrice === "premium") {
                matchesPrice = price >= 1000;
            }

            const shouldShow =
                matchesSearch &&
                matchesTheme &&
                matchesColor &&
                matchesAge &&
                matchesFormat &&
                matchesPrice;

            card.style.display = shouldShow ? "" : "none";

            if (shouldShow) {
                visibleCards.push(card);
            }
        });

        sortCards(visibleCards);

        resultCount.textContent =
            visibleCards.length +
            (visibleCards.length === 1 ? " invitation" : " invitations");

        noResults.style.display =
            visibleCards.length === 0 ? "block" : "none";
    }

    function sortCards(visibleCards) {

        const sortValue = sortFilter.value;

        visibleCards.sort(function (a, b) {

            if (sortValue === "az") {
                return a.dataset.name.localeCompare(b.dataset.name);
            }

            if (sortValue === "low") {
                return Number(a.dataset.price) - Number(b.dataset.price);
            }

            if (sortValue === "high") {
                return Number(b.dataset.price) - Number(a.dataset.price);
            }

            // Latest
            return Number(b.dataset.date) - Number(a.dataset.date);
        });

        visibleCards.forEach(function (card) {
            cardGrid.appendChild(card);
        });
    }

    function resetFilters() {

        searchInput.value = "";
        themeFilter.value = "";
        colorFilter.value = "";
        ageFilter.value = "";
        formatFilter.value = "";
        priceFilter.value = "";
        sortFilter.value = "latest";

        filterCards();
    }

    searchInput.addEventListener("input", filterCards);
    themeFilter.addEventListener("change", filterCards);
    colorFilter.addEventListener("change", filterCards);
    ageFilter.addEventListener("change", filterCards);
    formatFilter.addEventListener("change", filterCards);
    priceFilter.addEventListener("change", filterCards);
    sortFilter.addEventListener("change", filterCards);
    resetButton.addEventListener("click", resetFilters);

    // Choose button demo action
    gallery.querySelectorAll(".birthday-choose").forEach(function (button) {

        button.addEventListener("click", function () {

            const card = button.closest(".birthday-card");
            const invitationName = card.dataset.name;

            alert("You selected: " + invitationName);

            /*
              Later, you can connect this button to:
              - A custom invitation page
              - An invitation details form
              - A selected invitation preview
            */
        });
    });

    // Initial display
    filterCards();

});
// engagement

document.addEventListener("DOMContentLoaded", function () {

    const gallery = document.querySelector(".mayura-engagement-gallery");

    if (!gallery) return;

    const searchInput = gallery.querySelector("#engagementSearch");
    const designFilter = gallery.querySelector("#engagementDesign");
    const colorFilter = gallery.querySelector("#engagementColor");
    const coupleFilter = gallery.querySelector("#engagementCouple");
    const formatFilter = gallery.querySelector("#engagementFormat");
    const priceFilter = gallery.querySelector("#engagementPrice");
    const sortFilter = gallery.querySelector("#engagementSort");
    const resetButton = gallery.querySelector("#engagementReset");

    const cardGrid = gallery.querySelector("#engagementCardGrid");
    const resultCount = gallery.querySelector("#engagementResultCount");
    const noResults = gallery.querySelector("#engagementNoResults");

    const cards = Array.from(cardGrid.querySelectorAll(".engagement-card"));

    function filterCards() {

        const searchText = searchInput.value.trim().toLowerCase();
        const selectedDesign = designFilter.value;
        const selectedColor = colorFilter.value;
        const selectedCouple = coupleFilter.value;
        const selectedFormat = formatFilter.value;
        const selectedPrice = priceFilter.value;

        let visibleCards = [];

        cards.forEach(function (card) {

            const name = card.dataset.name.toLowerCase();
            const design = card.dataset.design;
            const color = card.dataset.color;
            const couple = card.dataset.couple;
            const format = card.dataset.format;
            const price = Number(card.dataset.price);

            const matchesSearch =
                name.includes(searchText) ||
                design.includes(searchText) ||
                color.includes(searchText) ||
                couple.includes(searchText);

            const matchesDesign =
                selectedDesign === "" || design === selectedDesign;

            const matchesColor =
                selectedColor === "" || color === selectedColor;

            const matchesCouple =
                selectedCouple === "" || couple === selectedCouple;

            const matchesFormat =
                selectedFormat === "" || format === selectedFormat;

            let matchesPrice = true;

            if (selectedPrice === "budget") {
                matchesPrice = price < 500;
            } else if (selectedPrice === "standard") {
                matchesPrice = price >= 500 && price < 1000;
            } else if (selectedPrice === "premium") {
                matchesPrice = price >= 1000;
            }

            const shouldShow =
                matchesSearch &&
                matchesDesign &&
                matchesColor &&
                matchesCouple &&
                matchesFormat &&
                matchesPrice;

            card.style.display = shouldShow ? "" : "none";

            if (shouldShow) {
                visibleCards.push(card);
            }
        });

        sortCards(visibleCards);

        resultCount.textContent =
            visibleCards.length +
            (visibleCards.length === 1 ? " invitation" : " invitations");

        noResults.style.display =
            visibleCards.length === 0 ? "block" : "none";
    }

    function sortCards(visibleCards) {

        const sortValue = sortFilter.value;

        visibleCards.sort(function (a, b) {

            if (sortValue === "az") {
                return a.dataset.name.localeCompare(b.dataset.name);
            }

            if (sortValue === "low") {
                return Number(a.dataset.price) - Number(b.dataset.price);
            }

            if (sortValue === "high") {
                return Number(b.dataset.price) - Number(a.dataset.price);
            }

            // Latest
            return Number(b.dataset.date) - Number(a.dataset.date);
        });

        visibleCards.forEach(function (card) {
            cardGrid.appendChild(card);
        });
    }

    function resetFilters() {

        searchInput.value = "";
        designFilter.value = "";
        colorFilter.value = "";
        coupleFilter.value = "";
        formatFilter.value = "";
        priceFilter.value = "";
        sortFilter.value = "latest";

        filterCards();
    }

    searchInput.addEventListener("input", filterCards);
    designFilter.addEventListener("change", filterCards);
    colorFilter.addEventListener("change", filterCards);
    coupleFilter.addEventListener("change", filterCards);
    formatFilter.addEventListener("change", filterCards);
    priceFilter.addEventListener("change", filterCards);
    sortFilter.addEventListener("change", filterCards);
    resetButton.addEventListener("click", resetFilters);

    // Choose button demo action
    gallery.querySelectorAll(".engagement-choose").forEach(function (button) {

        button.addEventListener("click", function () {

            const card = button.closest(".engagement-card");
            const invitationName = card.dataset.name;

            alert("You selected: " + invitationName);

            /*
              Later, you can replace the alert with:
              - Open a custom invitation page
              - Pass the invitation name to a form
              - Save the selected invitation
            */
        });
    });

    // Initial display
    filterCards();

});

// babyshower

const babySearch = document.getElementById("babySearch");
const babyThemeFilter = document.getElementById("babyThemeFilter");
const babyColorFilter = document.getElementById("babyColorFilter");
const babyStyleFilter = document.getElementById("babyStyleFilter");
const babyFormatFilter = document.getElementById("babyFormatFilter");
const babyPriceFilter = document.getElementById("babyPriceFilter");
const babySort = document.getElementById("babySort");
const babyReset = document.getElementById("babyReset");

const babyGrid = document.getElementById("babyInvitationGrid");
const babyCards = Array.from(document.querySelectorAll(".baby-card"));
const babyResultCount = document.getElementById("babyResultCount");
const babyNoResults = document.getElementById("babyNoResults");

function filterBabyCards() {
    const searchValue = babySearch.value.toLowerCase().trim();

    const themeValue = babyThemeFilter.value;
    const colorValue = babyColorFilter.value;
    const styleValue = babyStyleFilter.value;
    const formatValue = babyFormatFilter.value;
    const priceValue = babyPriceFilter.value;

    let visibleCards = [];

    babyCards.forEach(card => {
        const name = card.dataset.name.toLowerCase();
        const theme = card.dataset.theme;
        const color = card.dataset.color;
        const style = card.dataset.style;
        const format = card.dataset.format;
        const price = Number(card.dataset.price);

        let matchesPrice = true;

        if (priceValue === "budget") {
            matchesPrice = price < 500;
        } else if (priceValue === "standard") {
            matchesPrice = price >= 500 && price < 1000;
        } else if (priceValue === "premium") {
            matchesPrice = price >= 1000;
        }

        const matchesSearch = name.includes(searchValue);
        const matchesTheme = themeValue === "all" || theme === themeValue;
        const matchesColor = colorValue === "all" || color === colorValue;
        const matchesStyle = styleValue === "all" || style === styleValue;
        const matchesFormat = formatValue === "all" || format === formatValue;

        const isVisible =
            matchesSearch &&
            matchesTheme &&
            matchesColor &&
            matchesStyle &&
            matchesFormat &&
            matchesPrice;

        card.style.display = isVisible ? "" : "none";

        if (isVisible) {
            visibleCards.push(card);
        }
    });

    // Sorting
    if (babySort.value === "name") {
        visibleCards.sort((a, b) =>
            a.dataset.name.localeCompare(b.dataset.name)
        );
    } else if (babySort.value === "low-high") {
        visibleCards.sort((a, b) =>
            Number(a.dataset.price) - Number(b.dataset.price)
        );
    } else if (babySort.value === "high-low") {
        visibleCards.sort((a, b) =>
            Number(b.dataset.price) - Number(a.dataset.price)
        );
    }

    visibleCards.forEach(card => babyGrid.appendChild(card));

    babyResultCount.textContent = `${visibleCards.length} invitation designs found`;

    babyNoResults.style.display =
        visibleCards.length === 0 ? "block" : "none";
}

// Search and filters
babySearch.addEventListener("input", filterBabyCards);

babyThemeFilter.addEventListener("change", filterBabyCards);
babyColorFilter.addEventListener("change", filterBabyCards);
babyStyleFilter.addEventListener("change", filterBabyCards);
babyFormatFilter.addEventListener("change", filterBabyCards);
babyPriceFilter.addEventListener("change", filterBabyCards);
babySort.addEventListener("change", filterBabyCards);

// Reset
babyReset.addEventListener("click", function () {
    babySearch.value = "";
    babyThemeFilter.value = "all";
    babyColorFilter.value = "all";
    babyStyleFilter.value = "all";
    babyFormatFilter.value = "all";
    babyPriceFilter.value = "all";
    babySort.value = "latest";

    filterBabyCards();
});

// Choose design demo
document.querySelectorAll(".baby-choose-btn").forEach(button => {
    button.addEventListener("click", function () {
        const card = this.closest(".baby-card");
        const designName = card.dataset.name;
        const price = card.dataset.price;

        alert(`You selected: ${designName}\nPrice: ₹${price}`);
    });
});

// Initial count
filterBabyCards();

// housewarming

const houseSearch = document.getElementById("houseSearch");
const houseThemeFilter = document.getElementById("houseThemeFilter");
const houseColorFilter = document.getElementById("houseColorFilter");
const houseStyleFilter = document.getElementById("houseStyleFilter");
const houseFormatFilter = document.getElementById("houseFormatFilter");
const housePriceFilter = document.getElementById("housePriceFilter");
const houseSort = document.getElementById("houseSort");
const houseReset = document.getElementById("houseReset");

const houseGrid = document.getElementById("houseInvitationGrid");
const houseCards = Array.from(document.querySelectorAll(".house-card"));
const houseResultCount = document.getElementById("houseResultCount");
const houseNoResults = document.getElementById("houseNoResults");

function filterHouseCards() {
    const searchValue = houseSearch.value.toLowerCase().trim();

    const themeValue = houseThemeFilter.value;
    const colorValue = houseColorFilter.value;
    const styleValue = houseStyleFilter.value;
    const formatValue = houseFormatFilter.value;
    const priceValue = housePriceFilter.value;

    let visibleCards = [];

    houseCards.forEach(card => {
        const name = card.dataset.name.toLowerCase();
        const theme = card.dataset.theme;
        const color = card.dataset.color;
        const style = card.dataset.style;
        const format = card.dataset.format;
        const price = Number(card.dataset.price);

        let matchesPrice = true;

        if (priceValue === "budget") {
            matchesPrice = price < 500;
        } else if (priceValue === "standard") {
            matchesPrice = price >= 500 && price < 1000;
        } else if (priceValue === "premium") {
            matchesPrice = price >= 1000;
        }

        const matchesSearch = name.includes(searchValue);
        const matchesTheme = themeValue === "all" || theme === themeValue;
        const matchesColor = colorValue === "all" || color === colorValue;
        const matchesStyle = styleValue === "all" || style === styleValue;
        const matchesFormat = formatValue === "all" || format === formatValue;

        const isVisible =
            matchesSearch &&
            matchesTheme &&
            matchesColor &&
            matchesStyle &&
            matchesFormat &&
            matchesPrice;

        card.style.display = isVisible ? "" : "none";

        if (isVisible) {
            visibleCards.push(card);
        }
    });

    // Sorting
    if (houseSort.value === "name") {
        visibleCards.sort((a, b) =>
            a.dataset.name.localeCompare(b.dataset.name)
        );
    } else if (houseSort.value === "low-high") {
        visibleCards.sort((a, b) =>
            Number(a.dataset.price) - Number(b.dataset.price)
        );
    } else if (houseSort.value === "high-low") {
        visibleCards.sort((a, b) =>
            Number(b.dataset.price) - Number(a.dataset.price)
        );
    }

    visibleCards.forEach(card => houseGrid.appendChild(card));

    houseResultCount.textContent =
        `${visibleCards.length} invitation designs found`;

    houseNoResults.style.display =
        visibleCards.length === 0 ? "block" : "none";
}

// Search and filters
houseSearch.addEventListener("input", filterHouseCards);

houseThemeFilter.addEventListener("change", filterHouseCards);
houseColorFilter.addEventListener("change", filterHouseCards);
houseStyleFilter.addEventListener("change", filterHouseCards);
houseFormatFilter.addEventListener("change", filterHouseCards);
housePriceFilter.addEventListener("change", filterHouseCards);
houseSort.addEventListener("change", filterHouseCards);

// Reset filters
houseReset.addEventListener("click", function () {
    houseSearch.value = "";
    houseThemeFilter.value = "all";
    houseColorFilter.value = "all";
    houseStyleFilter.value = "all";
    houseFormatFilter.value = "all";
    housePriceFilter.value = "all";
    houseSort.value = "latest";

    filterHouseCards();
});

// Choose design demo
document.querySelectorAll(".house-choose-btn").forEach(button => {
    button.addEventListener("click", function () {
        const card = this.closest(".house-card");
        const designName = card.dataset.name;
        const price = card.dataset.price;

        alert(`You selected: ${designName}\nPrice: ₹${price}`);
    });
});

// Initial display
filterHouseCards();

// CTA

// Mayura Invites CTA animation
document.addEventListener("DOMContentLoaded", function () {

    const ctaSection = document.querySelector(".mayura-cta-section");

    if (!ctaSection) return;

    const ctaButtons = ctaSection.querySelectorAll(
        ".mayura-cta-btn, .mayura-cta-link"
    );

    // Button click animation
    ctaButtons.forEach(function (button) {

        button.addEventListener("click", function () {
            button.classList.add("mayura-cta-clicked");

            setTimeout(function () {
                button.classList.remove("mayura-cta-clicked");
            }, 300);
        });

    });

    // Reveal animation when section enters viewport
    if ("IntersectionObserver" in window) {

        const ctaObserver = new IntersectionObserver(function (entries) {

            entries.forEach(function (entry) {

                if (entry.isIntersecting) {
                    entry.target.classList.add("mayura-cta-active");
                    ctaObserver.unobserve(entry.target);
                }

            });

        }, {
            threshold: 0.2
        });

        ctaObserver.observe(ctaSection);
    }

});

// map

// Mayura Invites Map Reveal Animation
document.addEventListener("DOMContentLoaded", function () {

    const mapSection = document.querySelector(".mayura-map-section");

    if (!mapSection) return;

    mapSection.classList.add("mayura-map-hidden");

    const mapObserver = new IntersectionObserver(function (entries) {

        entries.forEach(function (entry) {

            if (entry.isIntersecting) {
                entry.target.classList.add("mayura-map-show");
                mapObserver.unobserve(entry.target);
            }

        });

    }, {
        threshold: 0.15
    });

    mapObserver.observe(mapSection);

});

// baptism

/* =================================
   BAPTISM GALLERY FILTER
================================= */

const baptismSearch = document.getElementById("baptismSearch");
const baptismTheme = document.getElementById("baptismTheme");
const baptismColor = document.getElementById("baptismColor");
const baptismStyle = document.getElementById("baptismStyle");
const baptismFormat = document.getElementById("baptismFormat");
const baptismPrice = document.getElementById("baptismPrice");
const baptismSort = document.getElementById("baptismSort");
const baptismReset = document.getElementById("baptismReset");

const baptismGrid = document.getElementById("baptismGrid");

if (baptismGrid) {

    const baptismCards = Array.from(
        document.querySelectorAll(".baptism-card")
    );

    const baptismCount = document.getElementById("baptismCount");
    const baptismNoResults = document.getElementById("baptismNoResults");

    function filterBaptismCards() {

        const searchValue = baptismSearch.value.toLowerCase().trim();

        let visibleCards = [];

        baptismCards.forEach(card => {

            const name = card.dataset.name.toLowerCase();
            const theme = card.dataset.theme;
            const color = card.dataset.color;
            const style = card.dataset.style;
            const format = card.dataset.format;
            const price = Number(card.dataset.price);

            let matchesPrice = true;

            if (baptismPrice.value === "budget") {
                matchesPrice = price < 500;
            } else if (baptismPrice.value === "standard") {
                matchesPrice = price >= 500 && price < 1000;
            } else if (baptismPrice.value === "premium") {
                matchesPrice = price >= 1000;
            }

            const matches =
                name.includes(searchValue) &&
                (baptismTheme.value === "all" || theme === baptismTheme.value) &&
                (baptismColor.value === "all" || color === baptismColor.value) &&
                (baptismStyle.value === "all" || style === baptismStyle.value) &&
                (baptismFormat.value === "all" || format === baptismFormat.value) &&
                matchesPrice;

            card.style.display = matches ? "" : "none";

            if (matches) {
                visibleCards.push(card);
            }
        });

        if (baptismSort.value === "name") {
            visibleCards.sort((a, b) =>
                a.dataset.name.localeCompare(b.dataset.name)
            );
        }

        if (baptismSort.value === "low-high") {
            visibleCards.sort((a, b) =>
                Number(a.dataset.price) - Number(b.dataset.price)
            );
        }

        if (baptismSort.value === "high-low") {
            visibleCards.sort((a, b) =>
                Number(b.dataset.price) - Number(a.dataset.price)
            );
        }

        visibleCards.forEach(card => baptismGrid.appendChild(card));

        baptismCount.textContent =
            `${visibleCards.length} invitation designs found`;

        baptismNoResults.style.display =
            visibleCards.length === 0 ? "block" : "none";
    }

    [
        baptismSearch,
        baptismTheme,
        baptismColor,
        baptismStyle,
        baptismFormat,
        baptismPrice,
        baptismSort
    ].forEach(element => {
        element.addEventListener(
            element === baptismSearch ? "input" : "change",
            filterBaptismCards
        );
    });

    baptismReset.addEventListener("click", function () {

        baptismSearch.value = "";
        baptismTheme.value = "all";
        baptismColor.value = "all";
        baptismStyle.value = "all";
        baptismFormat.value = "all";
        baptismPrice.value = "all";
        baptismSort.value = "latest";

        filterBaptismCards();
    });

    filterBaptismCards();
}


/* =================================
   CHOOSE DESIGN
================================= */

document.querySelectorAll(".baptism-choose").forEach(button => {

    button.addEventListener("click", function () {

        const card = this.closest(".baptism-card");

        const designName = card.dataset.name;
        const designPrice = card.dataset.price;
        const designImage = card.querySelector("img").getAttribute("src");

        const orderURL =
            "baptism-order.html" +
            "?name=" + encodeURIComponent(designName) +
            "&price=" + encodeURIComponent(designPrice) +
            "&image=" + encodeURIComponent(designImage);

        window.location.href = orderURL;

    });

});


/* =================================
   BOOKING FORM
================================= */

const baptismForm = document.getElementById("baptismBookingForm");

if (baptismForm) {

    const params = new URLSearchParams(window.location.search);

    const designName = params.get("name");
    const designPrice = Number(params.get("price"));
    const designImage = params.get("image");

    const selectedImage = document.getElementById("selectedImage");
    const selectedName = document.getElementById("selectedName");
    const selectedPrice = document.getElementById("selectedPrice");
    const totalAmount = document.getElementById("totalAmount");

    const selectedDesignInput =
        document.getElementById("selectedDesignInput");

    const selectedPriceInput =
        document.getElementById("selectedPriceInput");

    const hiddenDesign = document.getElementById("hiddenDesign");
    const hiddenPrice = document.getElementById("hiddenPrice");

    const quantityInput =
        document.getElementById("invitationQuantity");

    // Check selected design
    if (!designName || !designImage ||
        !Number.isFinite(designPrice) || designPrice <= 0) {

        alert("Please select a baptism invitation design first.");
        window.location.href = "baptism.html";

    } else {

        // Automatic design details
        selectedImage.src = designImage;
        selectedName.textContent = designName;
        selectedPrice.textContent = "₹" + designPrice.toLocaleString("en-IN");

        selectedDesignInput.value = designName;
        selectedPriceInput.value =
            "₹" + designPrice.toLocaleString("en-IN");

        hiddenDesign.value = designName;
        hiddenPrice.value = designPrice;

        // Calculate total amount
        function calculateTotal() {

            let quantity = Number(quantityInput.value);

            if (!Number.isFinite(quantity) || quantity < 1) {
                quantity = 1;
            }

            const total = designPrice * quantity;

            totalAmount.textContent =
                "₹" + total.toLocaleString("en-IN");
        }

        quantityInput.addEventListener("input", calculateTotal);

        calculateTotal();

    }

    // Minimum date is today
    const dateInput = document.getElementById("invitationDate");

    const today = new Date();
    const localToday = new Date(
        today.getTime() - today.getTimezoneOffset() * 60000
    ).toISOString().split("T")[0];

    dateInput.min = localToday;

    // Form submit
    baptismForm.addEventListener("submit", function (event) {

        event.preventDefault();

        const customerName =
            document.getElementById("customerName").value.trim();

        const customerEmail =
            document.getElementById("customerEmail").value.trim();

        const babyName =
            document.getElementById("babyName").value.trim();

        const quantity = Number(quantityInput.value);

        if (!customerName || !customerEmail || !babyName) {
            alert("Please fill in all required fields.");
            return;
        }

        if (!Number.isInteger(quantity) || quantity < 1 || quantity > 1000) {
            alert("Please enter a valid invitation quantity.");
            return;
        }

        // Store submitted details for the next page
        const bookingDetails = {
            customerName: customerName,
            customerEmail: customerEmail,
            babyName: babyName,
            baptismDate: dateInput.value,
            designName: designName,
            designPrice: designPrice,
            quantity: quantity,
            total: designPrice * quantity,
            message: document.getElementById("specialMessage").value
        };

        sessionStorage.setItem(
            "baptismBooking",
            JSON.stringify(bookingDetails)
        );

        window.location.href = "thankyou.html";

    });

}

// weddingform


document.addEventListener("DOMContentLoaded", function () {

    const selectedData = localStorage.getItem("selectedWedding");

    if (!selectedData) {
        alert("Please choose an invitation first.");
        window.location.href = "wedding.html";
        return;
    }

    const invitation = JSON.parse(selectedData);

   
    // Booking form
    const form = document.getElementById("weddingBookingForm");

    form.addEventListener("submit", function (event) {

        event.preventDefault();

        const bookingDetails = {
            invitationName: invitation.name,
            invitationPrice: invitation.price,
            invitationImage: invitation.image,

            customerName: document.getElementById("customerName").value,
            email: document.getElementById("customerEmail").value,
            phone: document.getElementById("customerPhone").value,
            weddingDate: document.getElementById("weddingDate").value,
            brideName: document.getElementById("brideName").value,
            groomName: document.getElementById("groomName").value,
            venue: document.getElementById("weddingVenue").value,
            message: document.getElementById("additionalMessage").value
        };

        localStorage.setItem(
            "weddingBookingDetails",
            JSON.stringify(bookingDetails)
        );

        window.location.href = "thankyou.html";

    });

});



// review


const reviewTrack = document.getElementById("miReviewTrack");

if (reviewTrack) {

    const originalGroup = reviewTrack.querySelector(".mi-review-group");

    if (originalGroup) {

        // Duplicate all 8 review cards
        const clonedGroup = originalGroup.cloneNode(true);

        // Mark duplicate cards as decorative
        clonedGroup.setAttribute("aria-hidden", "true");

        clonedGroup.querySelectorAll("img").forEach(img => {
            img.alt = "";
        });

        reviewTrack.appendChild(clonedGroup);

        // Set smooth scrolling speed based on content width
        const groupWidth = originalGroup.scrollWidth;
        const scrollSpeed = 45;

        reviewTrack.style.animationDuration =
            (groupWidth / scrollSpeed) + "s";
    }
}


// weddingtemplate


/* ==========================================
   MAYURA INVITES - WEDDING EDITOR
========================================== */

document.addEventListener("DOMContentLoaded", function () {

    // =====================================
    // 1. GET HTML ELEMENTS
    // =====================================

    const brideInput =
        document.getElementById("bride-name");

    const groomInput =
        document.getElementById("groom-name");

    const dateInput =
        document.getElementById("wedding-date");

    const timeInput =
        document.getElementById("wedding-time");

    const venueInput =
        document.getElementById("wedding-venue");

    const messageInput =
        document.getElementById("wedding-message");


    // PREVIEW ELEMENTS

    const bridePreview =
        document.getElementById("preview-bride");

    const groomPreview =
        document.getElementById("preview-groom");

    const datePreview =
        document.getElementById("preview-date");

    const timePreview =
        document.getElementById("preview-time");

    const venuePreview =
        document.getElementById("preview-venue");

    const messagePreview =
        document.getElementById("preview-message");


    // =====================================
    // 2. LIVE NAME EDITING
    // =====================================

    function updateBrideName() {

        bridePreview.textContent =
            brideInput.value.trim() || "Bride Name";

    }


    function updateGroomName() {

        groomPreview.textContent =
            groomInput.value.trim() || "Groom Name";

    }


    // =====================================
    // 3. LIVE DATE EDITING
    // =====================================

    function updateDate() {

        datePreview.textContent =
            dateInput.value.trim() || "Wedding Date";

    }


    // =====================================
    // 4. LIVE TIME EDITING
    // =====================================

    function updateTime() {

        timePreview.textContent =
            timeInput.value.trim() || "Wedding Time";

    }


    // =====================================
    // 5. LIVE VENUE EDITING
    // =====================================

    function updateVenue() {

        venuePreview.textContent =
            venueInput.value.trim() || "Wedding Venue";

    }


    // =====================================
    // 6. LIVE MESSAGE EDITING
    // =====================================

    function updateMessage() {

        messagePreview.textContent =
            messageInput.value.trim() || "Your Invitation Message";

    }


    // =====================================
    // 7. INPUT EVENTS
    // =====================================

    brideInput.addEventListener("input", updateBrideName);

    groomInput.addEventListener("input", updateGroomName);

    dateInput.addEventListener("input", updateDate);

    timeInput.addEventListener("input", updateTime);

    venueInput.addEventListener("input", updateVenue);

    messageInput.addEventListener("input", updateMessage);


    // =====================================
    // 8. INITIAL PREVIEW
    // =====================================

    updateBrideName();
    updateGroomName();
    updateDate();
    updateTime();
    updateVenue();
    updateMessage();


    // =====================================
    // 9. DOWNLOAD / PRINT
    // =====================================

    const downloadButton =
        document.getElementById("download-invitation");

    downloadButton.addEventListener("click", function () {

        window.print();

    });


});
// exampleedit


/* ============================================
   MAYURA INVITES - COMPLETE INVITATION SYSTEM
============================================ */

document.addEventListener("DOMContentLoaded", function () {

    const templatePage = document.getElementById("templatePage");
    const editorPage = document.getElementById("editorPage");
    const templateGrid = document.getElementById("templateGrid");
    const stage = document.getElementById("invitationStage");

    const themeName = document.getElementById("selectedThemeName");

    let selectedTheme = "All";
    let selectedTemplate = null;
    let selectedElement = null;
    let elementCounter = 0;

    let undoStack = [];
    let redoStack = [];

    const STAGE_WIDTH = 420;
    const STAGE_HEIGHT = 560;


    /* ========================================
       THEME DATA
    ======================================== */

    const themeAliases = {
        "Royal Gold": "Royal",
        "Floral Romance": "Floral",
        "Minimal Elegance": "Minimal",
        "Traditional": "Traditional",
        "Royal": "Royal",
        "Floral": "Floral",
        "Classic": "Classic",
        "Modern": "Modern",
        "Pastel": "Pastel",
        "Luxury": "Luxury"
    };


    /* ========================================
       TEMPLATE DATABASE
    ======================================== */

    const templates = [

        // ROYAL GOLD

        {
            id: "royal1",
            theme: "Royal",
            name: "Royal Golden Palace",
            className: "royal",
            deco: "👑",
            heading: "Wedding Invitation",
            bg: "#fff3d5",
            border: "double",
            titleColor: "#8b6425"
        },

        {
            id: "royal2",
            theme: "Royal",
            name: "Golden Elegance",
            className: "royal",
            deco: "✦ ✧ ✦",
            heading: "A Royal Celebration",
            bg: "#fff9e8",
            border: "double",
            titleColor: "#9c722c"
        },

        {
            id: "royal3",
            theme: "Royal",
            name: "Royal Heritage",
            className: "royal",
            deco: "❦ 👑 ❦",
            heading: "Together Forever",
            bg: "#f7e9c9",
            border: "solid",
            titleColor: "#78501e"
        },


        // FLORAL

        {
            id: "floral1",
            theme: "Floral",
            name: "Pink Floral Romance",
            className: "floral",
            deco: "🌸 ❀ 🌸",
            heading: "Wedding Invitation",
            bg: "#fff0f3",
            border: "solid",
            titleColor: "#a05c77"
        },

        {
            id: "floral2",
            theme: "Floral",
            name: "Blush Garden",
            className: "floral",
            deco: "💐 🌷 💐",
            heading: "A Beautiful Beginning",
            bg: "#fff5f3",
            border: "dashed",
            titleColor: "#a35e78"
        },

        {
            id: "floral3",
            theme: "Floral",
            name: "Rose Blossom",
            className: "floral",
            deco: "🌹 ✿ 🌹",
            heading: "With Love",
            bg: "#fce6ec",
            border: "double",
            titleColor: "#95516c"
        },


        // MINIMAL

        {
            id: "minimal1",
            theme: "Minimal",
            name: "Minimal White",
            className: "minimal",
            deco: "✧",
            heading: "The Wedding",
            bg: "#fffefa",
            border: "solid",
            titleColor: "#64594d"
        },

        {
            id: "minimal2",
            theme: "Minimal",
            name: "Elegant Beige",
            className: "minimal",
            deco: "♡",
            heading: "You're Invited",
            bg: "#f8f0e5",
            border: "none",
            titleColor: "#806b60"
        },

        {
            id: "minimal3",
            theme: "Minimal",
            name: "Simple Grace",
            className: "minimal",
            deco: "✦",
            heading: "A New Beginning",
            bg: "#f5f2ed",
            border: "double",
            titleColor: "#71665b"
        },


        // TRADITIONAL

        {
            id: "traditional1",
            theme: "Traditional",
            name: "Traditional Red",
            className: "traditional",
            deco: "🪷",
            heading: "Wedding Invitation",
            bg: "#8d2031",
            border: "double",
            titleColor: "#fff0c7"
        },

        {
            id: "traditional2",
            theme: "Traditional",
            name: "Temple Celebration",
            className: "traditional",
            deco: "🪔 ✦ 🪔",
            heading: "A Sacred Union",
            bg: "#a02b32",
            border: "solid",
            titleColor: "#ffe6a6"
        },

        {
            id: "traditional3",
            theme: "Traditional",
            name: "Classic Indian Wedding",
            className: "traditional",
            deco: "❀ 🪷 ❀",
            heading: "Wedding Ceremony",
            bg: "#781a2c",
            border: "double",
            titleColor: "#f8dca0"
        },


        // CLASSIC

        {
            id: "classic1",
            theme: "Classic",
            name: "Classic Cream",
            className: "classic",
            deco: "❦",
            heading: "Wedding Invitation",
            bg: "#f9eddb",
            border: "double",
            titleColor: "#70543a"
        },

        {
            id: "classic2",
            theme: "Classic",
            name: "Vintage Memories",
            className: "classic",
            deco: "✧ ❦ ✧",
            heading: "A Timeless Love",
            bg: "#eddfc8",
            border: "solid",
            titleColor: "#785c3f"
        },


        // MODERN

        {
            id: "modern1",
            theme: "Modern",
            name: "Modern Celebration",
            className: "modern",
            deco: "♡",
            heading: "Let's Celebrate",
            bg: "#f3e8e8",
            border: "none",
            titleColor: "#574b4b"
        },

        {
            id: "modern2",
            theme: "Modern",
            name: "Contemporary Love",
            className: "modern",
            deco: "✦ ✦",
            heading: "Our Special Day",
            bg: "#e9d9d4",
            border: "solid",
            titleColor: "#624e4b"
        },


        // PASTEL

        {
            id: "pastel1",
            theme: "Pastel",
            name: "Pastel Dreams",
            className: "pastel",
            deco: "🌸 ✨",
            heading: "A Sweet Beginning",
            bg: "#fce8ed",
            border: "solid",
            titleColor: "#916982"
        },

        {
            id: "pastel2",
            theme: "Pastel",
            name: "Lavender Love",
            className: "pastel",
            deco: "💜 ❀",
            heading: "Wedding Celebration",
            bg: "#e9e5fa",
            border: "double",
            titleColor: "#725e96"
        },


        // LUXURY

        {
            id: "luxury1",
            theme: "Luxury",
            name: "Black Gold Luxury",
            className: "luxury",
            deco: "👑 ✦",
            heading: "The Grand Celebration",
            bg: "#25201d",
            border: "double",
            titleColor: "#e8c98a"
        },

        {
            id: "luxury2",
            theme: "Luxury",
            name: "Midnight Elegance",
            className: "luxury",
            deco: "✧ ❦ ✧",
            heading: "Together Forever",
            bg: "#342b27",
            border: "solid",
            titleColor: "#e8c98a"
        }

    ];


    /* ========================================
       TEMPLATE PREVIEW GENERATION
    ======================================== */

    function displayTemplates() {

        templateGrid.innerHTML = "";

        let filtered = selectedTheme === "All"
            ? templates
            : templates.filter(item => item.theme === selectedTheme);

        themeName.textContent = selectedTheme === "All"
            ? "All Invitations"
            : selectedTheme;

        if (!filtered.length) {
            templateGrid.innerHTML =
                "<p>No templates available for this theme.</p>";
            return;
        }

        filtered.forEach(template => {

            const card = document.createElement("div");

            card.className = "template-card";

            const preview = document.createElement("div");

            preview.className =
                "template-preview " + template.className;

            const content = document.createElement("div");

            content.className = "preview-content";

            const deco = document.createElement("span");
            deco.className = "preview-deco";
            deco.textContent = template.deco;

            const heading = document.createElement("h3");
            heading.textContent = template.heading;

            const paragraph = document.createElement("p");
            paragraph.textContent =
                "Together with their families invite you to celebrate their special day.";

            content.append(deco, heading, paragraph);
            preview.appendChild(content);

            const info = document.createElement("div");

            info.className = "template-card-info";

            const title = document.createElement("h3");
            title.textContent = template.name;

            const choose = document.createElement("button");

            choose.className = "choose-btn";
            choose.textContent = "Choose Template";

            choose.addEventListener("click", function () {
                openEditor(template);
            });

            info.append(title, choose);
            card.append(preview, info);

            templateGrid.appendChild(card);

        });

    }


    /* ========================================
       THEME NAVIGATION
    ======================================== */

    function openTheme(theme) {

        selectedTheme = themeAliases[theme] || "All";

        displayTemplates();

        templatePage.classList.remove("hide");
        editorPage.classList.remove("show");

        window.scrollTo(0, 0);

    }


    // Read theme from URL

    const params = new URLSearchParams(window.location.search);

    const urlTheme = params.get("theme");

    if (urlTheme && (themeAliases[urlTheme] || urlTheme === "All")) {
        openTheme(urlTheme);
    } else {
        openTheme("All");
    }


    /* ========================================
       CONNECT EXISTING THEME BUTTONS
    ======================================== */

    // Also works when buttons are on the previous page.

    document.querySelectorAll("[data-theme]").forEach(button => {

        button.addEventListener("click", function () {

            const theme = this.dataset.theme;

            if (themeAliases[theme]) {
                window.location.href =
                    "invitation.html?theme=" +
                    encodeURIComponent(theme);
            }

        });

    });


    /* ========================================
       OPEN SELECTED TEMPLATE
    ======================================== */

    function openEditor(template) {

        selectedTemplate = template;

        templatePage.classList.add("hide");
        editorPage.classList.add("show");

        document.getElementById("currentTemplateName").textContent =
            template.name;

        stage.innerHTML = "";

        stage.style.backgroundColor = template.bg;
        stage.style.backgroundImage = "none";
        stage.style.borderStyle = template.border;
        stage.style.borderColor = template.titleColor;

        stage.dataset.templateId = template.id;

        selectedElement = null;

        undoStack = [];
        redoStack = [];

        elementCounter = 0;

        createDefaultInvitation(template);

        generateInvitationFields();

        saveHistory();

        updateSelectionPanel();

        switchTab("text");

        window.scrollTo(0, 0);

    }


    /* ========================================
       CREATE DEFAULT INVITATION
    ======================================== */

    function createDefaultInvitation(template) {

        const isTraditional = template.theme === "Traditional";
        const isLuxury = template.theme === "Luxury";

        const textColor = template.titleColor;

        const familyColor = isTraditional || isLuxury
            ? "#fff1cc"
            : "#76502e";

        const defaultElements = [

            {
                field: "decoration",
                text: template.deco,
                x: 60,
                y: 35,
                width: 300,
                height: 50,
                size: 28,
                color: textColor,
                font: "Arapey"
            },

            {
                field: "invitation",
                text: "YOU ARE CORDIALLY INVITED",
                x: 45,
                y: 105,
                width: 330,
                height: 35,
                size: 15,
                color: textColor,
                font: "Zilla Slab"
            },

            {
                field: "heading",
                text: template.heading,
                x: 35,
                y: 145,
                width: 350,
                height: 75,
                size: 36,
                color: textColor,
                font: "Great Vibes"
            },

            {
                field: "intro",
                text: "Together with their families",
                x: 35,
                y: 230,
                width: 350,
                height: 35,
                size: 16,
                color: familyColor,
                font: "Arapey"
            },

            {
                field: "bride",
                text: "Bride's Name",
                x: 35,
                y: 275,
                width: 350,
                height: 48,
                size: 30,
                color: textColor,
                font: "Great Vibes"
            },

            {
                field: "and",
                text: "&",
                x: 35,
                y: 322,
                width: 350,
                height: 35,
                size: 25,
                color: textColor,
                font: "Arapey"
            },

            {
                field: "groom",
                text: "Groom's Name",
                x: 35,
                y: 360,
                width: 350,
                height: 48,
                size: 30,
                color: textColor,
                font: "Great Vibes"
            },

            {
                field: "date",
                text: "Sunday, 20 December 2026",
                x: 35,
                y: 420,
                width: 350,
                height: 30,
                size: 17,
                color: familyColor,
                font: "Arapey"
            },

            {
                field: "time",
                text: "At 10:00 AM",
                x: 35,
                y: 455,
                width: 350,
                height: 25,
                size: 16,
                color: familyColor,
                font: "Arapey"
            },

            {
                field: "venue",
                text: "Wedding Venue",
                x: 35,
                y: 490,
                width: 350,
                height: 25,
                size: 19,
                color: textColor,
                font: "Arapey"
            },

            {
                field: "address",
                text: "Your Venue Address",
                x: 35,
                y: 520,
                width: 350,
                height: 25,
                size: 13,
                color: familyColor,
                font: "Zilla Slab"
            }

        ];

        defaultElements.forEach(item => {
            createElement(item);
        });

    }


    /* ========================================
       CREATE EDITABLE ELEMENT
    ======================================== */

    function createElement(options) {

        const element = document.createElement("div");

        element.className = "design-element";

        element.id = "element-" + (++elementCounter);

        element.dataset.field = options.field || "custom";
        element.dataset.type = options.type || "text";

        element.style.left = (options.x ?? 50) + "px";
        element.style.top = (options.y ?? 50) + "px";

        element.style.width = (options.width ?? 200) + "px";
        element.style.height = (options.height ?? 40) + "px";

        element.style.fontSize = (options.size ?? 22) + "px";

        element.style.fontFamily = options.font || "Arapey";

        element.style.color = options.color || "#76502e";

        element.style.fontWeight = options.bold ? "bold" : "normal";

        element.style.fontStyle = options.italic ? "italic" : "normal";

        element.style.textAlign = options.align || "center";

        element.style.transform =
            "rotate(" + (options.rotation || 0) + "deg)";

        element.dataset.rotation = options.rotation || 0;

        element.dataset.content = options.text || "";

        if (options.type === "image") {

            const img = document.createElement("img");

            img.src = options.src;
            img.alt = "Invitation image";

            img.style.width = "100%";
            img.style.height = "100%";
            img.style.objectFit = "cover";
            img.style.pointerEvents = "none";

            element.appendChild(img);

        } else {

            const content = document.createElement("div");

            content.className = "element-content";
            content.textContent = options.text || "New Text";

            element.appendChild(content);

        }

        const handle = document.createElement("span");

        handle.className = "resize-handle";

        element.appendChild(handle);

        stage.appendChild(element);

        makeElementInteractive(element);

        return element;

    }


    /* ========================================
       SELECT ELEMENT
    ======================================== */

    function selectElement(element) {

        document.querySelectorAll(".design-element").forEach(item => {
            item.classList.remove("selected");
        });

        selectedElement = element;

        if (!element) {
            updateSelectionPanel();
            return;
        }

        element.classList.add("selected");

        updateSelectionPanel();

        updateFormattingControls();

    }


    /* ========================================
       DRAG AND RESIZE
    ======================================== */

    function makeElementInteractive(element) {

        let startX = 0;
        let startY = 0;

        let initialLeft = 0;
        let initialTop = 0;

        let initialWidth = 0;
        let initialHeight = 0;

        let action = "";

        const handle = element.querySelector(".resize-handle");

        element.addEventListener("pointerdown", function (event) {

            if (event.button !== 0) return;

            event.preventDefault();

            selectElement(element);

            const stageRect = stage.getBoundingClientRect();

            const scaleX = stageRect.width / STAGE_WIDTH;
            const scaleY = stageRect.height / STAGE_HEIGHT;

            startX = event.clientX;
            startY = event.clientY;

            initialLeft = element.offsetLeft;
            initialTop = element.offsetTop;

            initialWidth = element.offsetWidth;
            initialHeight = element.offsetHeight;

            action = event.target === handle ? "resize" : "move";

            element.setPointerCapture(event.pointerId);

            saveHistory();

            function moveElement(moveEvent) {

                const dx = (moveEvent.clientX - startX) / scaleX;
                const dy = (moveEvent.clientY - startY) / scaleY;

                if (action === "move") {

                    const maxLeft = STAGE_WIDTH - element.offsetWidth;
                    const maxTop = STAGE_HEIGHT - element.offsetHeight;

                    element.style.left =
                        Math.max(0, Math.min(maxLeft, initialLeft + dx)) + "px";

                    element.style.top =
                        Math.max(0, Math.min(maxTop, initialTop + dy)) + "px";

                }

                if (action === "resize") {

                    element.style.width =
                        Math.max(20, Math.min(
                            STAGE_WIDTH - initialLeft,
                            initialWidth + dx
                        )) + "px";

                    element.style.height =
                        Math.max(15, Math.min(
                            STAGE_HEIGHT - initialTop,
                            initialHeight + dy
                        )) + "px";

                }

                updateSelectionPanel();

            }

            function stopElement() {

                element.removeEventListener("pointermove", moveElement);

                element.removeEventListener("pointerup", stopElement);

                element.removeEventListener("pointercancel", stopElement);

                updateSelectionPanel();

            }

            element.addEventListener("pointermove", moveElement);

            element.addEventListener("pointerup", stopElement);

            element.addEventListener("pointercancel", stopElement);

        });

    }


    /* ========================================
       GENERATE TEXT INPUT FIELDS
    ======================================== */

    function generateInvitationFields() {

        const container = document.getElementById("invitationFields");

        container.innerHTML = "";

        const fields = [
            ["invitation", "Invitation Heading"],
            ["heading", "Main Heading"],
            ["intro", "Intro Text"],
            ["bride", "Bride's Name"],
            ["groom", "Groom's Name"],
            ["date", "Wedding Date"],
            ["time", "Wedding Time"],
            ["venue", "Venue Name"],
            ["address", "Venue Address"]
        ];

        fields.forEach(([field, labelText]) => {

            const group = document.createElement("div");

            group.className = "field-group";

            const label = document.createElement("label");

            label.textContent = labelText;

            const input = document.createElement("input");

            input.type = "text";

            input.dataset.field = field;

            const element = findField(field);

            input.value = element
                ? element.dataset.content
                : "";

            input.addEventListener("focus", function () {

                const target = findField(field);

                if (target) selectElement(target);

            });

            input.addEventListener("change", function () {

                const target = findField(field);

                if (!target) return;

                saveHistory();

                target.dataset.content = input.value;

                const content = target.querySelector(".element-content");

                if (content) {
                    content.textContent = input.value;
                }

            });

            group.append(label, input);

            container.appendChild(group);

        });

    }


    function findField(field) {

        return Array.from(
            stage.querySelectorAll(".design-element")
        ).find(element => element.dataset.field === field);

    }


    /* ========================================
       TAB SWITCHING
    ======================================== */

    function switchTab(tab) {

        document.querySelectorAll(".tab-btn").forEach(button => {

            button.classList.toggle(
                "active",
                button.dataset.tab === tab
            );

        });

        document.querySelectorAll(".editor-panel").forEach(panel => {

            panel.classList.remove("active");

        });

        document.getElementById(tab + "Panel").classList.add("active");

    }


    document.querySelectorAll(".tab-btn").forEach(button => {

        button.addEventListener("click", function () {

            switchTab(this.dataset.tab);

        });

    });


    /* ========================================
       ADD NEW TEXT
    ======================================== */

    document.getElementById("addTextBtn").addEventListener("click", function () {

        saveHistory();

        const element = createElement({

            field: "custom",

            text: "Edit Your Text",

            x: 70,
            y: 250,

            width: 280,
            height: 45,

            size: 24,

            font: "Arapey",

            color: "#76502e"

        });

        selectElement(element);

    });


    /* ========================================
       ADD DECORATIVE ELEMENTS
    ======================================== */

    document.querySelectorAll("[data-element]").forEach(button => {

        button.addEventListener("click", function () {

            saveHistory();

            const element = createElement({

                field: "decoration",

                text: this.dataset.element,

                x: 160,
                y: 250,

                width: 75,
                height: 70,

                size: 40,

                font: "Arial",

                color: "#c58c9b"

            });

            selectElement(element);

        });

    });


    /* ========================================
       FONT FORMATTING
    ======================================== */

    function updateFormattingControls() {

        if (!selectedElement) return;

        const element = selectedElement;

        document.getElementById("fontFamily").value =
            element.style.fontFamily.replaceAll('"', '');

        document.getElementById("fontSize").value =
            parseInt(element.style.fontSize) || 22;

        document.getElementById("fontSizeValue").textContent =
            element.style.fontSize;

        document.getElementById("textColor").value =
            rgbToHex(element.style.color);

        document.getElementById("rotateText").value =
            Number(element.dataset.rotation) || 0;

        document.getElementById("boldBtn").classList.toggle(
            "active",
            element.style.fontWeight === "bold"
        );

        document.getElementById("italicBtn").classList.toggle(
            "active",
            element.style.fontStyle === "italic"
        );

        document.querySelectorAll(".align-btn").forEach(button => {

            button.classList.toggle(
                "active",
                button.dataset.align === element.style.textAlign
            );

        });

    }


    function updateTextStyle(property, value) {

        if (!selectedElement) return;

        saveHistory();

        selectedElement.style[property] = value;

    }


    document.getElementById("fontFamily").addEventListener("change", function () {

        updateTextStyle("fontFamily", this.value);

    });


    document.getElementById("fontSize").addEventListener("input", function () {

        if (!selectedElement) return;

        selectedElement.style.fontSize = this.value + "px";

        document.getElementById("fontSizeValue").textContent =
            this.value + " px";

    });

    document.getElementById("fontSize").addEventListener("change", saveHistory);


    document.getElementById("textColor").addEventListener("input", function () {

        if (!selectedElement) return;

        selectedElement.style.color = this.value;

    });

    document.getElementById("textColor").addEventListener("change", saveHistory);


    document.getElementById("boldBtn").addEventListener("click", function () {

        if (!selectedElement) return;

        saveHistory();

        selectedElement.style.fontWeight =
            selectedElement.style.fontWeight === "bold"
                ? "normal"
                : "bold";

        updateFormattingControls();

    });


    document.getElementById("italicBtn").addEventListener("click", function () {

        if (!selectedElement) return;

        saveHistory();

        selectedElement.style.fontStyle =
            selectedElement.style.fontStyle === "italic"
                ? "normal"
                : "italic";

        updateFormattingControls();

    });


    document.querySelectorAll(".align-btn").forEach(button => {

        button.addEventListener("click", function () {

            updateTextStyle("textAlign", this.dataset.align);

            updateFormattingControls();

        });

    });


    document.getElementById("rotateText").addEventListener("input", function () {

        if (!selectedElement) return;

        selectedElement.dataset.rotation = this.value;

        selectedElement.style.transform =
            "rotate(" + this.value + "deg)";

    });

    document.getElementById("rotateText").addEventListener("change", saveHistory);


    /* ========================================
       BACKGROUND COLOR
    ======================================== */

    document.getElementById("backgroundColor").addEventListener("input", function () {

        stage.style.backgroundColor = this.value;

        stage.style.backgroundImage = "none";

    });

    document.getElementById("backgroundColor").addEventListener("change", saveHistory);


    /* ========================================
       BACKGROUND IMAGE
    ======================================== */

    document.getElementById("backgroundImage").addEventListener("change", function () {

        const file = this.files[0];

        if (!file || !file.type.startsWith("image/")) return;

        const reader = new FileReader();

        reader.onload = function (event) {

            saveHistory();

            stage.style.backgroundImage =
                `url("${event.target.result}")`;

            stage.style.backgroundSize = "cover";

            stage.style.backgroundPosition = "center";

        };

        reader.readAsDataURL(file);

        this.value = "";

    });


    document.getElementById("removeBackground").addEventListener("click", function () {

        saveHistory();

        stage.style.backgroundImage = "none";

    });


    /* ========================================
       BORDER STYLE
    ======================================== */

    document.querySelectorAll("[data-border]").forEach(button => {

        button.addEventListener("click", function () {

            saveHistory();

            stage.style.borderStyle = this.dataset.border;

            document.querySelectorAll("[data-border]").forEach(item => {
                item.classList.remove("active");
            });

            this.classList.add("active");

        });

    });


    /* ========================================
       UPLOAD IMAGE
    ======================================== */

    document.getElementById("uploadImage").addEventListener("change", function () {

        const file = this.files[0];

        if (!file || !file.type.startsWith("image/")) return;

        const reader = new FileReader();

        reader.onload = function (event) {

            saveHistory();

            const element = createElement({

                field: "uploaded-image",

                type: "image",

                src: event.target.result,

                x: 110,
                y: 180,

                width: 200,
                height: 150

            });

            selectElement(element);

        };

        reader.readAsDataURL(file);

        this.value = "";

    });


    /* ========================================
       DELETE ELEMENT
    ======================================== */

    function deleteSelectedElement() {

        if (!selectedElement) return;

        saveHistory();

        selectedElement.remove();

        selectedElement = null;

        updateSelectionPanel();

    }


    document.getElementById("deleteSelected").addEventListener(
        "click",
        deleteSelectedElement
    );


    document.getElementById("removeSelectedImage").addEventListener(
        "click",
        function () {

            if (!selectedElement ||
                selectedElement.dataset.type !== "image") {
                return;
            }

            deleteSelectedElement();

        }
    );


    /* ========================================
       KEYBOARD DELETE
    ======================================== */

    document.addEventListener("keydown", function (event) {

        if (
            event.key === "Delete" &&
            selectedElement &&
            !["INPUT", "TEXTAREA"].includes(document.activeElement.tagName)
        ) {
            deleteSelectedElement();
        }

    });


    /* ========================================
       RIGHT PANEL POSITION CONTROLS
    ======================================== */

    function updateSelectionPanel() {

        const message = document.getElementById("selectionMessage");

        const fields = [
            "elementWidth",
            "elementHeight",
            "elementX",
            "elementY",
            "elementRotation",
            "applyPosition"
        ];

        if (!selectedElement) {

            message.textContent = "Select text or an element to edit.";

            fields.forEach(id => {
                document.getElementById(id).disabled = true;
            });

            return;

        }

        message.textContent =
            "Selected: " + selectedElement.dataset.field;

        fields.forEach(id => {
            document.getElementById(id).disabled = false;
        });

        document.getElementById("elementWidth").value =
            Math.round(selectedElement.offsetWidth);

        document.getElementById("elementHeight").value =
            Math.round(selectedElement.offsetHeight);

        document.getElementById("elementX").value =
            Math.round(selectedElement.offsetLeft);

        document.getElementById("elementY").value =
            Math.round(selectedElement.offsetTop);

        document.getElementById("elementRotation").value =
            Number(selectedElement.dataset.rotation) || 0;

    }


    document.getElementById("applyPosition").addEventListener("click", function () {

        if (!selectedElement) return;

        saveHistory();

        const width = Number(document.getElementById("elementWidth").value);

        const height = Number(document.getElementById("elementHeight").value);

        const x = Number(document.getElementById("elementX").value);

        const y = Number(document.getElementById("elementY").value);

        const rotation = Number(
            document.getElementById("elementRotation").value
        );

        if (
            !Number.isFinite(width) ||
            !Number.isFinite(height) ||
            !Number.isFinite(x) ||
            !Number.isFinite(y) ||
            !Number.isFinite(rotation)
        ) {
            alert("Please enter valid position values.");
            return;
        }

        if (
            width < 10 || height < 10 ||
            x < 0 || y < 0 ||
            x + width > STAGE_WIDTH ||
            y + height > STAGE_HEIGHT
        ) {
            alert("The element must stay inside the invitation.");
            return;
        }

        selectedElement.style.width = width + "px";

        selectedElement.style.height = height + "px";

        selectedElement.style.left = x + "px";

        selectedElement.style.top = y + "px";

        selectedElement.dataset.rotation = rotation;

        selectedElement.style.transform =
            "rotate(" + rotation + "deg)";

        updateSelectionPanel();

    });


    /* ========================================
       UNDO / REDO SYSTEM
    ======================================== */

    function getSnapshot() {

        const elements = Array.from(
            stage.querySelectorAll(".design-element")
        ).map(element => {

            const style = element.style;

            const img = element.querySelector("img");

            return {

                id: element.id,

                field: element.dataset.field,

                type: element.dataset.type,

                text: element.dataset.content,

                src: img ? img.src : null,

                x: style.left,

                y: style.top,

                width: style.width,

                height: style.height,

                fontSize: style.fontSize,

                fontFamily: style.fontFamily,

                color: style.color,

                fontWeight: style.fontWeight,

                fontStyle: style.fontStyle,

                textAlign: style.textAlign,

                rotation: element.dataset.rotation

            };

        });

        return {

            elements: elements,

            backgroundColor: stage.style.backgroundColor,

            backgroundImage: stage.style.backgroundImage,

            backgroundSize: stage.style.backgroundSize,

            backgroundPosition: stage.style.backgroundPosition,

            borderStyle: stage.style.borderStyle,

            borderColor: stage.style.borderColor

        };

    }


    function saveHistory() {

        const snapshot = JSON.stringify(getSnapshot());

        if (undoStack[undoStack.length - 1] === snapshot) {
            return;
        }

        undoStack.push(snapshot);

        if (undoStack.length > 60) {
            undoStack.shift();
        }

        redoStack = [];

    }


    function restoreSnapshot(snapshot) {

        const data = JSON.parse(snapshot);

        stage.innerHTML = "";

        stage.style.backgroundColor = data.backgroundColor || "";

        stage.style.backgroundImage = data.backgroundImage || "none";

        stage.style.backgroundSize = data.backgroundSize || "cover";

        stage.style.backgroundPosition =
            data.backgroundPosition || "center";

        stage.style.borderStyle = data.borderStyle || "solid";

        stage.style.borderColor = data.borderColor || "#c9a227";

        selectedElement = null;

        data.elements.forEach(item => {

            const element = createElement({

                field: item.field,

                type: item.type,

                text: item.text,

                src: item.src,

                x: parseFloat(item.x),

                y: parseFloat(item.y),

                width: parseFloat(item.width),

                height: parseFloat(item.height),

                size: parseFloat(item.fontSize),

                font: item.fontFamily,

                color: item.color,

                bold: item.fontWeight === "bold",

                italic: item.fontStyle === "italic",

                align: item.textAlign,

                rotation: Number(item.rotation)

            });

            element.id = item.id;

            element.dataset.content = item.text;

        });

        elementCounter = Math.max(
            elementCounter,
            data.elements.length
        );

        generateInvitationFields();

        updateSelectionPanel();

    }


    document.getElementById("undoBtn").addEventListener("click", function () {

        if (undoStack.length <= 1) return;

        redoStack.push(undoStack.pop());

        restoreSnapshot(undoStack[undoStack.length - 1]);

    });


    document.getElementById("redoBtn").addEventListener("click", function () {

        if (!redoStack.length) return;

        const snapshot = redoStack.pop();

        undoStack.push(snapshot);

        restoreSnapshot(snapshot);

    });


    /* ========================================
       RESET TEMPLATE
    ======================================== */

    document.getElementById("resetBtn").addEventListener("click", function () {

        if (!selectedTemplate) return;

        if (!confirm("Reset your invitation to the original template?")) {
            return;
        }

        openEditor(selectedTemplate);

    });


    /* ========================================
       BACK TO TEMPLATES
    ======================================== */

    document.getElementById("backToTemplates").addEventListener(
        "click",
        function () {

            if (!confirm("Return to template selection? Your current edits will not be saved.")) {
                return;
            }

            selectedElement = null;

            editorPage.classList.remove("show");

            templatePage.classList.remove("hide");

            window.scrollTo(0, 0);

        }
    );


    /* ========================================
       RGB TO HEX
    ======================================== */

    function rgbToHex(color) {

        if (!color) return "#76502e";

        if (color.startsWith("#")) return color;

        const values = color.match(/\d+/g);

        if (!values || values.length < 3) return "#76502e";

        return "#" + values.slice(0, 3).map(value => {

            return Number(value).toString(16).padStart(2, "0");

        }).join("");

    }


    /* ========================================
       DOWNLOAD IMAGE / PDF
    ======================================== */

    async function createInvitationImage(format = "png") {

        const oldSelection = selectedElement;

        const oldScroll = window.scrollY;

        document.querySelectorAll(".design-element").forEach(element => {
            element.classList.remove("selected");
        });

        const oldDisplay = [];

        stage.querySelectorAll(".resize-handle").forEach(handle => {

            oldDisplay.push(handle.style.display);

            handle.style.display = "none";

        });

        try {

            if (document.fonts && document.fonts.ready) {
                await document.fonts.ready;
            }

            const canvas = await html2canvas(stage, {

                scale: 3,

                useCORS: true,

                allowTaint: false,

                backgroundColor: null,

                width: STAGE_WIDTH,

                height: STAGE_HEIGHT,

                logging: false

            });

            return canvas.toDataURL(
                format === "jpg" ? "image/jpeg" : "image/png",
                0.95
            );

        } finally {

            stage.querySelectorAll(".resize-handle").forEach(
                (handle, index) => {

                    handle.style.display = oldDisplay[index] || "";

                }
            );

            if (oldSelection && oldSelection.isConnected) {
                selectElement(oldSelection);
            }

            window.scrollTo(0, oldScroll);

        }

    }


    function downloadFile(data, filename) {

        const link = document.createElement("a");

        link.href = data;

        link.download = filename;

        document.body.appendChild(link);

        link.click();

        link.remove();

    }


    document.getElementById("downloadPNG").addEventListener("click", async function () {

        if (!selectedTemplate) return;

        try {

            const image = await createInvitationImage("png");

            downloadFile(
                image,
                "Mayura-Invitation.png"
            );

        } catch (error) {

            console.error(error);

            alert("Unable to download image. Please try again.");

        }

    });


    document.getElementById("downloadJPG").addEventListener("click", async function () {

        if (!selectedTemplate) return;

        try {

            const image = await createInvitationImage("jpg");

            downloadFile(
                image,
                "Mayura-Invitation.jpg"
            );

        } catch (error) {

            console.error(error);

            alert("Unable to download image. Please try again.");

        }

    });


    document.getElementById("downloadPDF").addEventListener("click", async function () {

        if (!selectedTemplate) return;

        try {

            const image = await createInvitationImage("png");

            const { jsPDF } = window.jspdf;

            const pdf = new jsPDF({

                orientation: "portrait",

                unit: "mm",

                format: [148, 198]

            });

            pdf.addImage(
                image,
                "PNG",
                0,
                0,
                148,
                198
            );

            pdf.save("Mayura-Invitation.pdf");

        } catch (error) {

            console.error(error);

            alert("Unable to download PDF. Please try again.");

        }

    });


    /* ========================================
       FINISH INITIALIZATION
    ======================================== */

    updateSelectionPanel();

});

// edit

/* ============================================================
   MAYURA INVITES — invitation.js
   Theme navigation · Template gallery · Full invitation editor
   ============================================================ */
(() => {
'use strict';

/* ---------------- helpers ---------------- */
const $  = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const W = 500, H = 700;                 // base stage size (px)

let UID = 1;
const uid = () => 'it' + (UID++) + Math.random().toString(36).slice(2, 6);

/* Text item factory */
function T(text, o = {}) {
  return Object.assign({
    type: 'text', text, x: 50, y: 50, w: 80, size: 18,
    font: 'Poppins', color: '#444444', weight: 400,
    italic: false, underline: false, align: 'center',
    spacing: 0, lineH: 1.3, rot: 0, opacity: 1
  }, o, { id: uid() });
}
/* Picture / SVG-sticker item factory (ratio = height / width) */
function P(src, o = {}) {
  return Object.assign({
    type: 'image', src, x: 50, y: 50, w: 30, ratio: 1,
    rot: 0, opacity: 1, radius: 0, flip: false
  }, o, { id: uid() });
}

/* ============================================================
   SVG ASSET FACTORY — every graphic is generated as an inline
   SVG data-URI, tinted with the active theme's palette.
   ============================================================ */
const SVGX = (() => {
  const uri = (w, h, body) =>
    'data:image/svg+xml;charset=utf-8,' +
    encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}">${body}</svg>`);

  const petals = (cx, cy, r, fill, core) => {
    let s = '';
    for (let a = 0; a < 360; a += 72)
      s += `<ellipse cx="${cx}" cy="${cy - r * 0.72}" rx="${r * 0.42}" ry="${r * 0.72}" fill="${fill}" transform="rotate(${a} ${cx} ${cy})"/>`;
    return s + `<circle cx="${cx}" cy="${cy}" r="${r * 0.34}" fill="${core}"/>`;
  };
  const leaf = (cx, cy, rx, ry, rot, fill, op = 1) =>
    `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${fill}" opacity="${op}" transform="rotate(${rot} ${cx} ${cy})"/>`;
  const diamond = (x, y, s, fill) =>
    `<rect x="${-s / 2}" y="${-s / 2}" width="${s}" height="${s}" fill="${fill}" transform="translate(${x} ${y}) rotate(45)"/>`;
  const star = (cx, cy, r, fill, op = 1) =>
    `<path d="M ${cx} ${cy - r} C ${cx + r * .12} ${cy - r * .28} ${cx + r * .28} ${cy - r * .12} ${cx + r} ${cy} ` +
    `C ${cx + r * .28} ${cy + r * .12} ${cx + r * .12} ${cy + r * .28} ${cx} ${cy + r} ` +
    `C ${cx - r * .12} ${cy + r * .28} ${cx - r * .28} ${cy + r * .12} ${cx - r} ${cy} ` +
    `C ${cx - r * .28} ${cy - r * .12} ${cx - r * .12} ${cy - r * .28} ${cx} ${cy - r} Z" fill="${fill}" opacity="${op}"/>`;

  const flower = c => uri(100, 100,
    petals(50, 44, 26, c.accent, c.contrast) +
    leaf(30, 74, 16, 7, 40, c.accent, .55) +
    leaf(70, 74, 16, 7, -40, c.accent, .55));

  const rose = c => uri(100, 110,
    `<circle cx="50" cy="46" r="30" fill="${c.accent}"/>` +
    `<path d="M28 42 Q40 22 60 32" fill="none" stroke="${c.contrast}" stroke-width="3" stroke-linecap="round" opacity=".8"/>` +
    `<path d="M32 56 Q50 66 68 54" fill="none" stroke="${c.contrast}" stroke-width="3" stroke-linecap="round" opacity=".8"/>` +
    `<path d="M46 34 Q60 42 54 56" fill="none" stroke="${c.contrast}" stroke-width="3" stroke-linecap="round" opacity=".8"/>` +
    `<circle cx="50" cy="46" r="6" fill="${c.contrast}" opacity=".8"/>` +
    leaf(34, 92, 18, 8, 50, c.accent, .6) +
    leaf(66, 92, 18, 8, -50, c.accent, .6));

  const branch = c => {
    let s = `<path d="M8 62 Q100 18 192 62" fill="none" stroke="${c.accent}" stroke-width="2.5" opacity=".8"/>`;
    for (let i = 1; i <= 7; i++) {
      const t = i / 8, x = 8 + 184 * t, y = 62 - 88 * t + 88 * t * t, up = i % 2 ? -1 : 1;
      s += leaf(x, y + up * 5, 16, 6, up * 38, c.accent, .75);
    }
    return uri(200, 80, s);
  };

  const eucalyptus = c => {
    let s = `<path d="M10 70 Q100 40 190 70" fill="none" stroke="${c.accent}" stroke-width="2" opacity=".7"/>`;
    for (let i = 1; i <= 6; i++) {
      const t = i / 7, x = 10 + 180 * t, y = 70 - 60 * t + 60 * t * t;
      s += `<circle cx="${x}" cy="${y - 10}" r="9" fill="${c.accent}" opacity=".55"/>` +
           `<circle cx="${x}" cy="${y + 10}" r="7" fill="${c.accent}" opacity=".4"/>`;
    }
    return uri(200, 80, s);
  };

  const butterfly = c => uri(120, 100,
    `<g fill="${c.accent}">
       <path d="M58 50 C40 18 12 24 20 48 C8 62 28 82 58 58 Z" opacity=".92"/>
       <path d="M62 50 C80 18 108 24 100 48 C112 62 92 82 62 58 Z" opacity=".92"/>
     </g>
     <g fill="${c.contrast}" opacity=".55"><circle cx="34" cy="42" r="6"/><circle cx="86" cy="42" r="6"/></g>
     <ellipse cx="60" cy="56" rx="4" ry="14" fill="${c.accent}"/>
     <path d="M56 44 Q50 32 44 28 M64 44 Q70 32 76 28" stroke="${c.accent}" stroke-width="2" fill="none" stroke-linecap="round"/>`);

  const heart = c => uri(100, 95,
    `<path d="M50 88 C22 64 8 46 8 30 A21 21 0 0 1 50 24 A21 21 0 0 1 92 30 C92 46 78 64 50 88 Z" fill="${c.accent}"/>`);

  const rings = c => uri(200, 140,
    `<circle cx="80" cy="80" r="42" fill="none" stroke="${c.accent}" stroke-width="7"/>` +
    `<circle cx="122" cy="80" r="42" fill="none" stroke="${c.accent}" stroke-width="7" opacity=".85"/>` +
    `<path d="M100 16 L112 28 L100 40 L88 28 Z" fill="${c.accent}"/>`);

  const diya = c => uri(200, 140,
    `<circle cx="100" cy="45" r="34" fill="${c.accent}" opacity=".18"/>` +
    `<path d="M100 16 C113 38 113 58 100 72 C87 58 87 38 100 16 Z" fill="${c.accent}"/>` +
    `<circle cx="100" cy="50" r="6" fill="${c.contrast}"/>` +
    `<path d="M35 84 Q100 130 165 84 Z" fill="${c.accent}"/>` +
    `<rect x="35" y="80" width="130" height="6" rx="3" fill="${c.accent}"/>`);

  const mandala = c => {
    let s = `<circle cx="250" cy="250" r="238" fill="none" stroke="${c.accent}" stroke-width="1.5"/>` +
            `<circle cx="250" cy="250" r="206" fill="none" stroke="${c.accent}" stroke-width="1" opacity=".7"/>`;
    for (let a = 0; a < 360; a += 30)
      s += `<ellipse cx="250" cy="118" rx="24" ry="58" fill="none" stroke="${c.accent}" stroke-width="1.6" opacity=".85" transform="rotate(${a} 250 250)"/>`;
    for (let a = 15; a < 360; a += 30)
      s += `<ellipse cx="250" cy="146" rx="13" ry="40" fill="${c.accent}" opacity=".4" transform="rotate(${a} 250 250)"/>`;
    s += `<circle cx="250" cy="250" r="72" fill="none" stroke="${c.accent}" stroke-width="1.6"/>`;
    for (let a = 0; a < 360; a += 30)
      s += `<circle cx="250" cy="178" r="5" fill="${c.accent}" transform="rotate(${a} 250 250)"/>`;
    s += `<circle cx="250" cy="250" r="26" fill="${c.accent}" opacity=".85"/>` +
         `<circle cx="250" cy="250" r="12" fill="${c.contrast}" opacity=".8"/>`;
    for (let a = 0; a < 360; a += 15)
      s += `<circle cx="250" cy="12" r="2.5" fill="${c.accent}" transform="rotate(${a} 250 250)"/>`;
    return uri(500, 500, s);
  };

  const sparkle = c => uri(100, 100,
    star(50, 50, 46, c.accent) +
    `<g transform="rotate(45 50 50)">${star(50, 50, 18, c.accent, .8)}</g>`);

  const feather = c => {
    let s = '';
    for (let i = 0; i < 9; i++) {
      const y = 70 + i * 20;
      s += `<path d="M58 ${y} Q40 ${y - 14} ${26 - i} ${y - 22}" stroke="${c.accent}" stroke-width="2" fill="none" opacity=".6"/>` +
           `<path d="M60 ${y} Q78 ${y - 14} ${92 + i * 0.5} ${y - 22}" stroke="${c.accent}" stroke-width="2" fill="none" opacity=".6"/>`;
    }
    s += `<path d="M60 290 Q52 210 58 130 Q62 80 60 20" fill="none" stroke="${c.accent}" stroke-width="3"/>` +
         `<ellipse cx="60" cy="52" rx="24" ry="38" fill="${c.accent}"/>` +
         `<ellipse cx="60" cy="52" rx="14" ry="24" fill="${c.contrast}" opacity=".85"/>` +
         `<circle cx="60" cy="52" r="7" fill="${c.accent}"/>`;
    return uri(120, 300, s);
  };

  const laurel = c => {
    let side = `<path d="M40 150 Q70 90 120 28" fill="none" stroke="${c.accent}" stroke-width="3"/>`;
    for (let i = 0; i < 6; i++) {
      const t = (i + 0.6) / 6;
      const x = 40 + 60 * t + 20 * t * t, y = 150 - 120 * t - 2 * t * t;
      side += leaf(x, y - 4, 15, 6, -55 + i * 12, c.accent, .8);
    }
    return uri(300, 160, side + `<g transform="translate(300 0) scale(-1 1)">${side}</g>`);
  };

  const paisley = c => uri(100, 130,
    `<path d="M52 12 C82 34 84 72 54 112 C26 78 28 40 52 12 Z" fill="none" stroke="${c.accent}" stroke-width="4"/>` +
    `<path d="M52 30 C68 46 68 66 52 88 C40 66 42 48 52 30 Z" fill="${c.accent}" opacity=".5"/>` +
    `<circle cx="52" cy="22" r="5" fill="${c.accent}"/>`);

  const crown = c => uri(200, 140,
    `<path d="M30 96 L30 48 L62 74 L100 26 L138 74 L170 48 L170 96 Z" fill="${c.accent}"/>` +
    `<rect x="30" y="96" width="140" height="16" rx="6" fill="${c.accent}"/>` +
    `<circle cx="30" cy="44" r="9" fill="${c.accent}"/><circle cx="100" cy="22" r="10" fill="${c.accent}"/><circle cx="170" cy="44" r="9" fill="${c.accent}"/>` +
    `<circle cx="100" cy="70" r="8" fill="${c.contrast}" opacity=".8"/>`);

  const bunting = c => {
    let s = `<path d="M4 18 Q200 96 396 18" fill="none" stroke="${c.accent}" stroke-width="3"/>`;
    for (let i = 0; i < 9; i++) {
      const t = (i + 0.5) / 9, x = 4 + 392 * t, y = 18 + 156 * t - 156 * t * t;
      s += `<path d="M${x - 15} ${y + 2} L${x + 15} ${y + 2} L${x} ${y + 30} Z" fill="${c.accent}" opacity="${i % 2 ? .55 : .9}"/>`;
    }
    return uri(400, 140, s);
  };

  const divider = c => uri(320, 60,
    `<line x1="24" y1="30" x2="132" y2="30" stroke="${c.accent}" stroke-width="2"/>` +
    `<line x1="188" y1="30" x2="296" y2="30" stroke="${c.accent}" stroke-width="2"/>` +
    diamond(160, 30, 14, c.accent) +
    `<circle cx="12" cy="30" r="4" fill="${c.accent}"/><circle cx="308" cy="30" r="4" fill="${c.accent}"/>`);

  const band = c => uri(500, 170,
    `<rect x="6" y="6" width="488" height="158" rx="28" fill="${c.accent}" opacity=".96"/>` +
    `<rect x="18" y="18" width="464" height="134" rx="20" fill="none" stroke="${c.contrast}" stroke-width="1.5" opacity=".5"/>`);

  const wreath = c => uri(200, 200,
    `<path d="M100 172 C58 138 28 112 28 82 A36 36 0 0 1 100 62 A36 36 0 0 1 172 82 C172 112 142 138 100 172 Z" fill="none" stroke="${c.accent}" stroke-width="6"/>` +
    petals(100, 60, 16, c.accent, c.contrast) +
    petals(46, 76, 12, c.accent, c.contrast) +
    petals(154, 76, 12, c.accent, c.contrast) +
    petals(72, 140, 11, c.accent, c.contrast) +
    petals(128, 140, 11, c.accent, c.contrast) +
    leaf(64, 62, 14, 6, -45, c.accent, .7) +
    leaf(136, 62, 14, 6, 45, c.accent, .7));

  const frame = c => uri(500, 700,
    `<rect x="14" y="14" width="472" height="672" fill="none" stroke="${c.accent}" stroke-width="3"/>` +
    `<rect x="30" y="30" width="440" height="640" fill="none" stroke="${c.accent}" stroke-width="1.2" opacity=".8"/>` +
    `<g fill="${c.accent}">` +
      diamond(14, 14, 16, c.accent) + diamond(486, 14, 16, c.accent) +
      diamond(14, 686, 16, c.accent) + diamond(486, 686, 16, c.accent) +
      diamond(250, 14, 10, c.accent) + diamond(250, 686, 10, c.accent) +
      diamond(14, 350, 10, c.accent) + diamond(486, 350, 10, c.accent) +
    `</g>`);

  const arch = c => uri(500, 700,
    `<path d="M74 700 L74 316 A176 176 0 0 1 426 316 L426 700" fill="none" stroke="${c.accent}" stroke-width="4"/>` +
    `<path d="M92 700 L92 330 A158 158 0 0 1 408 330 L408 700" fill="none" stroke="${c.accent}" stroke-width="1.4" opacity=".7"/>` +
    petals(250, 140, 16, c.accent, c.contrast));

  const circleFrame = c => uri(500, 500,
    `<circle cx="250" cy="250" r="236" fill="none" stroke="${c.accent}" stroke-width="3"/>` +
    `<circle cx="250" cy="250" r="222" fill="none" stroke="${c.accent}" stroke-width="1.2" opacity=".7"/>` +
    `<g fill="${c.accent}">` +
      diamond(250, 14, 12, c.accent) + diamond(250, 486, 12, c.accent) +
      diamond(14, 250, 12, c.accent) + diamond(486, 250, 12, c.accent) +
    `</g>`);

  const cornerFloral = c => uri(320, 320,
    petals(64, 64, 44, c.accent, c.contrast) +
    petals(152, 44, 26, c.accent, c.contrast) +
    petals(44, 152, 26, c.accent, c.contrast) +
    leaf(122, 98, 26, 10, 38, c.accent, .55) +
    leaf(98, 122, 26, 10, 128, c.accent, .55) +
    leaf(196, 58, 20, 8, 8, c.accent, .45) +
    leaf(58, 196, 20, 8, 82, c.accent, .45) +
    `<path d="M152 44 Q238 30 316 38" stroke="${c.accent}" stroke-width="2" fill="none" opacity=".7"/>` +
    `<path d="M44 152 Q30 238 38 316" stroke="${c.accent}" stroke-width="2" fill="none" opacity=".7"/>` +
    `<g fill="${c.accent}" opacity=".8">
       <circle cx="250" cy="34" r="3"/><circle cx="280" cy="36" r="3"/><circle cx="306" cy="40" r="3"/>
       <circle cx="34" cy="250" r="3"/><circle cx="36" cy="280" r="3"/><circle cx="40" cy="306" r="3"/>
     </g>`);

  const sparkleScatter = c => {
    const pts = [[70, 90, 20, .9], [430, 110, 14, .7], [120, 620, 16, .8], [400, 590, 12, .7],
                 [250, 70, 10, .6], [460, 380, 10, .5], [40, 360, 10, .5]];
    let s = '';
    pts.forEach(p => { s += star(p[0], p[1], p[2], c.accent, p[3]); });
    return uri(500, 700, s);
  };

  return { flower, rose, branch, eucalyptus, butterfly, heart, rings, diya, mandala,
           sparkle, feather, laurel, paisley, crown, bunting, divider, band, wreath,
           frame, arch, circleFrame, cornerFloral, sparkleScatter };
})();

/* ============================================================
   THEMES — the 10 buttons from the "Create Invitation" section.
   Every theme gets its own palette, fonts and 6 templates.
   ============================================================ */
const THEMES = {
  'royal-gold': {
    label: 'Royal Gold', symbol: '✦',
    desc: 'Majestic maroon & gold designs for a grand celebration',
    c: { bg1: '#2a0a12', bg2: '#5a1428', accent: '#e2b95f', text: '#f7ead0', sub: '#d9bd8a', contrast: '#3a0d18', script: 'Great Vibes', serif: 'Cinzel', sans: 'Poppins' },
    picks: [['grand','Royal Heritage'],['sparkle','Golden Majesty'],['mandala','Majestic Mandala'],['arch','Regal Arch'],['monogram','Golden Monogram'],['banner','Royal Proclamation']]
  },
  'floral-romance': {
    label: 'Floral Romance', symbol: '❀',
    desc: 'Blush blooms and dreamy script for your love story',
    c: { bg1: '#fdf1f4', bg2: '#f7d7e2', accent: '#c26a87', text: '#5d3546', sub: '#a06f82', contrast: '#ffffff', script: 'Parisienne', serif: 'Cormorant Garamond', sans: 'Poppins' },
    picks: [['floral','Rose Garden'],['wreath','Love in Bloom'],['banner','Petal Promise'],['grand','Blush Royale'],['arch','Sweetheart Arch'],['mandala','Romantic Mandala']]
  },
  'minimal-elegance': {
    label: 'Minimal Elegance', symbol: '♡',
    desc: 'Clean lines, calm colours and timeless grace',
    c: { bg1: '#fbf9f5', bg2: '#f0eae0', accent: '#a58a5e', text: '#3a342d', sub: '#8a8177', contrast: '#fbf9f5', script: 'Cormorant Garamond', serif: 'Marcellus', sans: 'Raleway' },
    picks: [['minimal','Pure & Simple'],['monogram','Ivory Monogram'],['arch','Clean Arch'],['wreath','Delicate Heart'],['banner','Whispered Words'],['grand','Quiet Grandeur']]
  },
  'traditional': {
    label: 'Traditional', symbol: '✧',
    desc: 'Rich Indian motifs, mandalas and festive warmth',
    c: { bg1: '#fff7e8', bg2: '#f6e3bd', accent: '#b8431f', text: '#54301c', sub: '#8a5a2a', contrast: '#fff7e8', script: 'Dancing Script', serif: 'Playfair Display', sans: 'Poppins' },
    picks: [['mandala','Heritage Mandala'],['grand','Royal Courtyard'],['floral','Phoolon Ki Raat'],['arch','Vedic Arch'],['banner','Shubh Vivah'],['monogram','Parampara Monogram']]
  },
  'royal': {
    label: 'Royal', symbol: '',
    desc: 'Deep navy and gold — stately invitations for grand affairs',
    c: { bg1: '#0e1c3f', bg2: '#233767', accent: '#d9b45b', text: '#f2e9d8', sub: '#c2b285', contrast: '#1c2c56', script: 'Great Vibes', serif: 'Cinzel', sans: 'Raleway' },
    picks: [['grand','Crown Jewel'],['sparkle','Midnight Majesty'],['arch','Sovereign Arch'],['monogram','Noble Monogram'],['band','Regal Band'],['mandala','Dynasty Mandala']]
  },
  'floral': {
    label: 'Floral', symbol: '',
    desc: 'Fresh botanicals in soft garden greens',
    c: { bg1: '#eef7ee', bg2: '#d7ecdd', accent: '#4f8a63', text: '#2e4a3a', sub: '#6f927d', contrast: '#ffffff', script: 'Dancing Script', serif: 'Lora', sans: 'Quicksand' },
    picks: [['floral','Meadow Fresh'],['wreath','Blooming Heart'],['mandala','Botanical Mandala'],['banner','Garden Invite'],['minimal','Spring Minimal'],['arch','Leafy Arch']]
  },
  'classic': {
    label: 'Classic', symbol: '',
    desc: 'Cream, burgundy and everlasting etiquette',
    c: { bg1: '#f7f0e4', bg2: '#ecdfc9', accent: '#7d2e2e', text: '#43312b', sub: '#7d5f53', contrast: '#f7f0e4', script: 'Great Vibes', serif: 'Playfair Display', sans: 'Lora' },
    picks: [['banner','Timeless Banner'],['grand','Heritage Grand'],['minimal','Simply Classic'],['monogram','Vintage Monogram'],['band','Bordeaux Band'],['wreath','Evergreen Heart']]
  },
  'modern': {
    label: 'Modern', symbol: '',
    desc: 'Bold contemporary typography on moody charcoal',
    c: { bg1: '#16171b', bg2: '#262831', accent: '#d8d3c8', text: '#f4f2ec', sub: '#9a978f', contrast: '#16171b', script: 'Playfair Display', serif: 'Marcellus', sans: 'Poppins' },
    picks: [['minimal','Mono Minimal'],['sparkle','Night Sparkle'],['band','Bold Band'],['monogram','Metro Monogram'],['arch','Line Arch'],['banner','Contemporary Banner']]
  },
  'pastel': {
    label: 'Pastel', symbol: '',
    desc: 'Soft lilac dreams and candy-toned romance',
    c: { bg1: '#eef3fc', bg2: '#e6def7', accent: '#8f7bd7', text: '#494463', sub: '#7f79a3', contrast: '#ffffff', script: 'Dancing Script', serif: 'Lora', sans: 'Quicksand' },
    picks: [['floral','Cotton Candy'],['wreath','Pastel Hearts'],['banner','Dreamy Banner'],['minimal','Soft Minimal'],['monogram','Lilac Monogram'],['mandala','Powder Mandala']]
  },
  'luxury': {
    label: 'Luxury', symbol: '',
    desc: 'Black-tie opulence with shimmering gold accents',
    c: { bg1: '#0d0c0a', bg2: '#1d1a15', accent: '#d4af37', text: '#f5ecd7', sub: '#b7a36c', contrast: '#14110c', script: 'Great Vibes', serif: 'Cinzel', sans: 'Marcellus' },
    picks: [['sparkle','Gilded Night'],['grand','Imperial Gold'],['monogram','Velvet Monogram'],['band','Onyx Band'],['arch','Opulent Arch'],['minimal','Noir Minimal']]
  }
};

/* ============================================================
   TEMPLATE LAYOUTS — 10 base designs, rendered in each theme's
   palette. Coordinates are % of the 500×700 stage.
   ============================================================ */
const LAYOUTS = {
  grand: c => ({ bg: `linear-gradient(165deg, ${c.bg1}, ${c.bg2})`, items: [
    P(SVGX.frame(c), { x: 50, y: 50, w: 94, ratio: 1.4, opacity: .95 }),
    T('SAVE THE DATE', { y: 16, size: 13, font: c.sans, color: c.sub, spacing: 6, weight: 600 }),
    T('Aarav & Meera', { y: 33, size: 56, font: c.script, color: c.text, lineH: 1.05 }),
    P(SVGX.divider(c), { y: 45.5, w: 42, ratio: 0.1875 }),
    T('Monday, 24 November 2025', { y: 53, size: 16, font: c.serif, color: c.text, weight: 500 }),
    T('at seven o clock in the evening', { y: 58.5, size: 12.5, font: c.serif, italic: true, color: c.sub }),
    T('THE GRAND PALACE BANQUET', { y: 66, size: 13.5, font: c.sans, color: c.accent, weight: 600, spacing: 2 }),
    T('12 Royal Lane, Jaipur, Rajasthan', { y: 70.5, size: 11.5, font: c.sans, color: c.sub }),
    T('Blessings & love from both families', { y: 78, size: 11, font: c.serif, italic: true, color: c.sub }),
    T('RSVP · Maya · +91 98765 43210', { y: 84, size: 11, font: c.sans, color: c.sub, spacing: 1 })
  ]}),

  arch: c => ({ bg: `linear-gradient(165deg, ${c.bg1}, ${c.bg2})`, items: [
    P(SVGX.arch(c), { x: 50, y: 50, w: 86, ratio: 1.4 }),
    T('THE WEDDING OF', { y: 24, size: 11, spacing: 5, font: c.sans, color: c.sub, weight: 600 }),
    T('Aarav', { y: 34, size: 40, font: c.script, color: c.text }),
    T('and', { y: 41, size: 15, font: c.serif, italic: true, color: c.accent }),
    T('Meera', { y: 48, size: 40, font: c.script, color: c.text }),
    T('SATURDAY · 14 FEBRUARY 2026', { y: 58, size: 12, spacing: 3, font: c.sans, color: c.text, weight: 500 }),
    T('at 7:00 PM', { y: 63, size: 12, font: c.serif, italic: true, color: c.sub }),
    T('Lakeview Garden, Udaipur', { y: 70, size: 13, font: c.sans, color: c.accent, weight: 600 }),
    T('Dinner & celebrations to follow', { y: 75, size: 11, font: c.sans, color: c.sub })
  ]}),

  floral: c => ({ bg: `linear-gradient(165deg, ${c.bg1}, ${c.bg2})`, items: [
    P(SVGX.cornerFloral(c), { x: 22, y: 16, w: 52, ratio: 1 }),
    P(SVGX.cornerFloral(c), { x: 78, y: 84, w: 52, ratio: 1, rot: 180 }),
    T('THE WEDDING CELEBRATION OF', { y: 30, size: 11, spacing: 4, font: c.sans, color: c.sub, weight: 600 }),
    T('Aarav & Meera', { y: 41, size: 52, font: c.script, color: c.text }),
    P(SVGX.divider(c), { y: 50, w: 40, ratio: 0.1875 }),
    T('Sunday, 8 June 2026 · 6:30 PM', { y: 57, size: 14, font: c.serif, color: c.text, weight: 500 }),
    T('Rosewood Estate, Mysore', { y: 64, size: 13, font: c.sans, color: c.accent, weight: 600 }),
    T('Join us for dinner, dance & memories', { y: 69, size: 11.5, font: c.serif, italic: true, color: c.sub }),
    T('#AaravWedsMeera', { y: 84, size: 13, font: c.sans, color: c.accent, spacing: 2 })
  ]}),

  mandala: c => ({ bg: `linear-gradient(165deg, ${c.bg1}, ${c.bg2})`, items: [
    P(SVGX.mandala(c), { x: 50, y: 46, w: 80, ratio: 1, opacity: .28 }),
    T('WITH THE BLESSINGS OF OUR FAMILIES', { y: 13, size: 10, spacing: 3, font: c.sans, color: c.sub, weight: 600 }),
    T('The Wedding of', { y: 19.5, size: 13, font: c.serif, italic: true, color: c.accent }),
    T('Aarav & Meera', { y: 29, size: 50, font: c.script, color: c.text }),
    P(SVGX.divider(c), { y: 39, w: 36, ratio: 0.1875 }),
    T('SATURDAY, 21 MARCH 2026', { y: 46, size: 13, spacing: 3, font: c.sans, color: c.text, weight: 600 }),
    T('7:00 PM onwards', { y: 51.5, size: 12, font: c.serif, italic: true, color: c.sub }),
    T('The Royal Orchid, Jaipur', { y: 60, size: 13.5, font: c.sans, color: c.accent, weight: 600 }),
    T('Plot 8, Palace Road, Jaipur', { y: 64.5, size: 11.5, font: c.sans, color: c.sub }),
    T('Dinner · Dance · Blessings', { y: 71, size: 11, font: c.serif, italic: true, color: c.sub }),
    T('#ForeverAaravMeera', { y: 88, size: 12, font: c.sans, color: c.accent, spacing: 2 })
  ]}),

  minimal: c => ({ bg: `linear-gradient(170deg, ${c.bg1}, ${c.bg2})`, items: [
    T('SAVE THE DATE', { y: 20, size: 11, spacing: 8, font: c.sans, color: c.sub, weight: 500 }),
    T('Aarav', { y: 33, size: 40, font: c.serif, weight: 500, color: c.text }),
    T('&', { y: 39.5, size: 16, font: c.serif, italic: true, color: c.accent }),
    T('Meera', { y: 46, size: 40, font: c.serif, weight: 500, color: c.text }),
    P(SVGX.divider(c), { y: 54, w: 34, ratio: 0.1875, opacity: .8 }),
    T('Saturday, 12 September 2026 · 6 PM', { y: 60, size: 12.5, font: c.sans, color: c.text }),
    T('The Ivory House, Alibaug', { y: 65.5, size: 12, font: c.sans, color: c.sub }),
    T('kindly RSVP by 1 August', { y: 73, size: 11, font: c.serif, italic: true, color: c.sub }),
    P(SVGX.sparkle(c), { y: 82, w: 8, ratio: 1, opacity: .85 })
  ]}),

  monogram: c => ({ bg: `linear-gradient(165deg, ${c.bg1}, ${c.bg2})`, items: [
    P(SVGX.circleFrame(c), { x: 50, y: 27, w: 34, ratio: 1 }),
    T('A · M', { x: 50, y: 27, size: 24, font: c.serif, color: c.accent, spacing: 4, weight: 600 }),
    T('CELEBRATE WITH US', { y: 12, size: 10, spacing: 6, font: c.sans, color: c.sub, weight: 600 }),
    T('Aarav & Meera', { y: 49, size: 44, font: c.script, color: c.text }),
    T('invite you to share in their joy', { y: 56, size: 12.5, font: c.serif, italic: true, color: c.sub }),
    T('as they exchange vows', { y: 60.5, size: 12.5, font: c.serif, italic: true, color: c.sub }),
    P(SVGX.divider(c), { y: 66, w: 34, ratio: 0.1875 }),
    T('Friday, 2 October 2026 · 7 PM', { y: 72, size: 13, font: c.sans, color: c.text, weight: 500 }),
    T('Heritage Hall, Cochin', { y: 77, size: 12.5, font: c.sans, color: c.accent, weight: 600 }),
    T('Fort Kochi, Kerala', { y: 81.5, size: 11.5, font: c.sans, color: c.sub })
  ]}),

  banner: c => ({ bg: `linear-gradient(165deg, ${c.bg1}, ${c.bg2})`, items: [
    T('Wedding Invitation', { y: 17, size: 44, font: c.script, color: c.accent }),
    P(SVGX.divider(c), { y: 26, w: 40, ratio: 0.1875 }),
    T('You are cordially invited to the wedding of', { y: 33, size: 12, font: c.serif, italic: true, color: c.sub }),
    T('Aarav', { y: 42, size: 44, font: c.script, color: c.text }),
    T('and', { y: 49, size: 14, font: c.serif, italic: true, color: c.sub }),
    T('Meera', { y: 56, size: 44, font: c.script, color: c.text }),
    P(SVGX.divider(c), { y: 64, w: 36, ratio: 0.1875 }),
    T('Thursday, 5 November 2026 · 7:30 PM', { y: 70, size: 13, font: c.sans, color: c.text, weight: 500 }),
    T('Emerald Bay Resort, Goa', { y: 75.5, size: 13, font: c.sans, color: c.accent, weight: 600 }),
    T('Cavelossim Beach, Goa', { y: 80, size: 11.5, font: c.sans, color: c.sub }),
    P(SVGX.heart(c), { y: 89, w: 9, ratio: 0.95, opacity: .9 })
  ]}),

  band: c => ({ bg: `linear-gradient(165deg, ${c.bg1}, ${c.bg2})`, items: [
    P(SVGX.band(c), { x: 50, y: 40, w: 88, ratio: 0.34, opacity: .97 }),
    T('SAVE THE DATE', { y: 22, size: 12, spacing: 6, font: c.sans, color: c.sub, weight: 600 }),
    T('Aarav & Meera', { x: 50, y: 40, size: 46, font: c.script, color: c.contrast }),
    T('Saturday, 18 July 2026 · 6:00 PM', { y: 57, size: 13.5, font: c.serif, color: c.text, weight: 500 }),
    T('Sunset Pavilion, Pondicherry', { y: 64, size: 13, font: c.sans, color: c.accent, weight: 600 }),
    T('Blue Flag Beach, Promenade', { y: 68.5, size: 11.5, font: c.sans, color: c.sub }),
    T('With love & blessings', { y: 82, size: 12, font: c.serif, italic: true, color: c.sub })
  ]}),

  sparkle: c => ({ bg: `linear-gradient(165deg, ${c.bg1}, ${c.bg2})`, items: [
    P(SVGX.sparkleScatter(c), { x: 50, y: 50, w: 100, ratio: 1.4, opacity: .9 }),
    T('THE WEDDING OF', { y: 18, size: 11, spacing: 8, font: c.sans, color: c.sub, weight: 600 }),
    T('Aarav & Meera', { y: 31, size: 54, font: c.script, color: c.accent }),
    P(SVGX.divider(c), { y: 42, w: 40, ratio: 0.1875 }),
    T('24 · 11 · 2026', { y: 50, size: 22, font: c.serif, color: c.text, spacing: 6, weight: 500 }),
    T('SEVEN O CLOCK IN THE EVENING', { y: 57, size: 10, spacing: 4, font: c.sans, color: c.sub, weight: 500 }),
    T('THE GRAND BALLROOM', { y: 66, size: 13, spacing: 3, font: c.sans, color: c.accent, weight: 700 }),
    T('Taj Palace, New Delhi', { y: 71, size: 11.5, font: c.sans, color: c.sub }),
    T('Black tie · Dinner & dance', { y: 80, size: 11, font: c.serif, italic: true, color: c.sub })
  ]}),

  wreath: c => ({ bg: `linear-gradient(165deg, ${c.bg1}, ${c.bg2})`, items: [
    P(SVGX.wreath(c), { x: 50, y: 33, w: 56, ratio: 1 }),
    T('SAVE THE DATE', { y: 14, size: 11, spacing: 6, font: c.sans, color: c.sub, weight: 600 }),
    T('Aarav & Meera', { x: 50, y: 33, size: 32, font: c.script, color: c.text }),
    T('are getting married', { y: 39, size: 11.5, font: c.serif, italic: true, color: c.sub }),
    T('Sunday, 25 January 2026', { y: 52, size: 14, font: c.serif, color: c.text, weight: 500 }),
    T('Ceremony at 6 PM · Reception at 8 PM', { y: 58, size: 11.5, font: c.sans, color: c.sub }),
    T('Willow Creek Farm, Nashik', { y: 66, size: 13, font: c.sans, color: c.accent, weight: 600 }),
    T('Gangapur Road, Nashik, Maharashtra', { y: 70.5, size: 11.5, font: c.sans, color: c.sub }),
    T('Dinner, dancing & celebrations to follow', { y: 82, size: 11, font: c.serif, italic: true, color: c.sub })
  ]})
};

/* Sticker / element library shown in the Elements tab */
const STICKERS = [
  { id:'flower',    name:'Flower',        w:16, ratio:1,      make:c=>SVGX.flower(c) },
  { id:'rose',      name:'Rose',          w:14, ratio:1.1,    make:c=>SVGX.rose(c) },
  { id:'branch',    name:'Leaf Branch',   w:26, ratio:0.4,    make:c=>SVGX.branch(c) },
  { id:'euca',      name:'Eucalyptus',    w:26, ratio:0.4,    make:c=>SVGX.eucalyptus(c) },
  { id:'butterfly', name:'Butterfly',     w:16, ratio:0.833,  make:c=>SVGX.butterfly(c) },
  { id:'heart',     name:'Heart',         w:10, ratio:0.95,   make:c=>SVGX.heart(c) },
  { id:'rings',     name:'Wedding Rings', w:16, ratio:0.7,    make:c=>SVGX.rings(c) },
  { id:'diya',      name:'Diya',          w:16, ratio:0.7,    make:c=>SVGX.diya(c) },
  { id:'mandala',   name:'Mandala',       w:36, ratio:1,      make:c=>SVGX.mandala(c) },
  { id:'sparkle',   name:'Sparkle',       w:9,  ratio:1,      make:c=>SVGX.sparkle(c) },
  { id:'feather',   name:'Peacock Feather', w:13, ratio:2.5,  make:c=>SVGX.feather(c) },
  { id:'laurel',    name:'Laurel',        w:30, ratio:0.533,  make:c=>SVGX.laurel(c) },
  { id:'paisley',   name:'Paisley',       w:12, ratio:1.3,    make:c=>SVGX.paisley(c) },
  { id:'crown',     name:'Crown',         w:18, ratio:0.7,    make:c=>SVGX.crown(c) },
  { id:'bunting',   name:'Bunting',       w:42, ratio:0.35,   make:c=>SVGX.bunting(c) },
  { id:'divider',   name:'Divider',       w:38, ratio:0.1875, make:c=>SVGX.divider(c) },
  { id:'band',      name:'Banner Band',   w:64, ratio:0.34,   make:c=>SVGX.band(c) },
  { id:'wreath',    name:'Heart Wreath',  w:48, ratio:1,      make:c=>SVGX.wreath(c) },
  { id:'frame',     name:'Royal Frame',   w:92, ratio:1.4,    make:c=>SVGX.frame(c) },
  { id:'arch',      name:'Arch',          w:82, ratio:1.4,    make:c=>SVGX.arch(c) }
];

const FONTS = ['Great Vibes','Dancing Script','Parisienne','Cormorant Garamond',
               'Playfair Display','Cinzel','Marcellus','Lora','Poppins','Quicksand','Raleway'];

const BG_PRESETS = [
  'linear-gradient(160deg,#fdf6ec,#f6e3c8)',
  'linear-gradient(160deg,#2a0a12,#5a1428)',
  'linear-gradient(160deg,#0e1c3f,#233767)',
  'linear-gradient(160deg,#fdf1f4,#f7d7e2)',
  'linear-gradient(160deg,#eef3fc,#e6def7)',
  'linear-gradient(160deg,#eef7ee,#d7ecdd)',
  'linear-gradient(160deg,#16171b,#262831)',
  'linear-gradient(160deg,#0d0c0a,#1d1a15)',
  'linear-gradient(135deg,#f7f0e4,#ecdfc9)',
  'linear-gradient(160deg,#fff7e8,#f6e3bd)',
  'linear-gradient(160deg,#fbf9f5,#f0eae0)',
  'linear-gradient(160deg,#5a1428,#8a2440)'
];

/* Build (and cache) the 6 templates of a theme */
const tplCache = {};
function getTemplates(key) {
  if (tplCache[key]) return tplCache[key];
  const th = THEMES[key];
  if (!th) return null;
  tplCache[key] = th.picks.map(([layoutKey, name], i) => {
    const def = LAYOUTS[layoutKey](th.c);
    return { id: key + '-' + i, name, layout: layoutKey,
             state: { bg: { css: def.bg, image: null }, items: def.items } };
  });
  return tplCache[key];
}

/* ============================================================
   STATE
   ============================================================ */
const stageEl = $('#stage'), stageBg = $('#stageBg');
let state = null;              // {bg:{css,image}, items:[...]}
let selectedId = null;
let current = null;            // {themeKey, theme, tpl, originalBg}
let histStack = [], histIdx = -1;
let hTimer = null;
let drag = null;

const selected = () => state ? (state.items.find(i => i.id === selectedId) || null) : null;
const itemById = id => state ? state.items.find(i => i.id === id) : null;
const itemElOf = it => stageEl.querySelector(`.item[data-id="${it.id}"]`);

function toast(msg, type = 'ok') {
  const t = $('#toast');
  t.textContent = msg;
  t.className = 'show ' + type;
  clearTimeout(t._t);
  t._t = setTimeout(() => { t.className = ''; }, 2600);
}

/* ============================================================
   HISTORY (undo / redo)
   ============================================================ */
function pushHistory() {
  if (!state) return;
  const snap = JSON.stringify(state);
  if (histStack[histIdx] === snap) return;
  histStack = histStack.slice(0, histIdx + 1);
  histStack.push(snap);
  if (histStack.length > 60) histStack.shift();
  histIdx = histStack.length - 1;
  updateHistBtns();
}
function historySoon() { clearTimeout(hTimer); hTimer = setTimeout(pushHistory, 350); }

function undo() {
  if (histIdx > 0) { histIdx--; state = JSON.parse(histStack[histIdx]); afterHistory(); }
}
function redo() {
  if (histIdx < histStack.length - 1) { histIdx++; state = JSON.parse(histStack[histIdx]); afterHistory(); }
}
function afterHistory() {
  if (!itemById(selectedId)) selectedId = null;
  renderAll();
}
function updateHistBtns() {
  $('#undoBtn').disabled = histIdx <= 0;
  $('#redoBtn').disabled = histIdx >= histStack.length - 1;
}

/* ============================================================
   STAGE RENDERING
   ============================================================ */
function applyItemStyle(el, it) {
  el.style.left = it.x + '%';
  el.style.top = it.y + '%';
  el.style.width = it.w + '%';
  el.style.transform = `translate(-50%,-50%) rotate(${it.rot || 0}deg)`;
  el.style.opacity = it.opacity == null ? 1 : it.opacity;

  if (it.type === 'text') {
    el.style.height = 'auto';
    el.style.fontFamily = `'${it.font}', serif`;
    el.style.fontSize = it.size + 'px';
    el.style.fontWeight = it.weight || 400;
    el.style.fontStyle = it.italic ? 'italic' : 'normal';
    el.style.textDecoration = it.underline ? 'underline' : 'none';
    el.style.textAlign = it.align || 'center';
    el.style.color = it.color;
    el.style.letterSpacing = (it.spacing || 0) + 'px';
    el.style.lineHeight = it.lineH || 1.3;
    el.style.whiteSpace = 'pre-wrap';
    el.style.borderRadius = '0';
  } else {
    const h = Math.round((it.ratio || 1) * it.w / 100 * W);
    el.style.height = h + 'px';
    el.style.overflow = 'hidden';
    el.style.borderRadius = (it.radius || 0) + 'px';
    const img = el.querySelector('img');
    if (img) {
      img.style.width = '100%'; img.style.height = '100%';
      img.style.objectFit = 'fill'; img.style.display = 'block';
      img.style.transform = it.flip ? 'scaleX(-1)' : 'none';
    }
  }
}

function itemEl(it, mini) {
  const el = document.createElement('div');
  el.className = 'item ' + (it.type === 'text' ? 'it-text' : 'it-image');
  el.dataset.id = it.id;
  applyItemStyle(el, it);

  if (it.type === 'text') {
    el.textContent = it.text;
    if (!mini) {
      el.addEventListener('input', () => {
        if (el.contentEditable === 'true') {
          it.text = el.innerText;
          if (selectedId === it.id) $('#tContent').value = it.text;
        }
      });
      el.addEventListener('blur', () => {
        if (el.contentEditable === 'true') { el.contentEditable = 'false'; pushHistory(); }
      });
    }
  } else {
    const img = document.createElement('img');
    img.src = it.src; img.alt = ''; img.draggable = false;
    el.appendChild(img);
  }
  return el;
}

function attachHandles(el) {
  const rot = document.createElement('div');
  rot.className = 'handle h-rot'; rot.textContent = '⟳';
  rot.title = 'Drag to rotate';
  const rsz = document.createElement('div');
  rsz.className = 'handle h-resize'; rsz.textContent = '⤢';
  rsz.title = 'Drag to resize';
  rot.setAttribute('data-html2canvas-ignore', '');
  rsz.setAttribute('data-html2canvas-ignore', '');
  el.appendChild(rot); el.appendChild(rsz);
}

function applyBg() {
  if (!state) return;
  stageBg.style.background = state.bg.image
    ? `url("${state.bg.image}") center / cover no-repeat`
    : (state.bg.css || '#ffffff');
}

function renderAll() {
  $$('.item', stageEl).forEach(n => n.remove());
  state.items.forEach((it, i) => {
    const el = itemEl(it, false);
    el.style.zIndex = i + 1;
    stageEl.appendChild(el);
    if (it.id === selectedId) { el.classList.add('selected'); attachHandles(el); }
  });
  applyBg();
  syncPanels();
  updateHistBtns();
}

function syncSelected() {
  const it = selected();
  if (!it) return;
  const el = itemElOf(it);
  if (el) applyItemStyle(el, it);
}

/* ============================================================
   SELECTION & PANELS
   ============================================================ */
function select(it, opts = {}) {
  $$('.item.selected', stageEl).forEach(el => {
    el.classList.remove('selected');
    $$('.handle', el).forEach(h => h.remove());
  });
  const wasNull = selectedId === null;
  selectedId = it ? it.id : null;
  if (it) {
    const el = itemElOf(it);
    if (el) { el.classList.add('selected'); attachHandles(el); }
    if (opts.tab || (wasNull && !$('#page-editor').hidden)) {
      activateTab(it.type === 'text' ? 'text' : 'images');
    }
  }
  syncPanels();
}

function activateTab(name) {
  $$('.tab').forEach(b => b.classList.toggle('on', b.dataset.tab === name));
  ['text', 'bg', 'elements', 'images'].forEach(t => { $('#tab-' + t).hidden = (t !== name); });
}

const hex6 = v => /^#[0-9a-fA-F]{6}$/.test(v) ? v : '#000000';

function syncPanels() {
  const it = selected();
  $('#selActions').hidden = !it;
  const isT = !!it && it.type === 'text';
  const isI = !!it && it.type === 'image';
  $('#textProps').hidden = !isT;
  $('#textEmpty').hidden = isT;
  $('#imgProps').hidden = !isI;

  if (isT) {
    $('#tContent').value = it.text;
    const sel = $('#tFont');
    if (![...sel.options].some(o => o.value === it.font)) {
      const o = document.createElement('option'); o.value = o.textContent = it.font; sel.appendChild(o);
    }
    sel.value = it.font;
    $('#tColor').value = hex6(it.color);
    $('#tSize').value = it.size;        $('#tSizeVal').textContent = it.size + 'px';
    $('#tBold').classList.toggle('on', (it.weight || 400) >= 600);
    $('#tItalic').classList.toggle('on', !!it.italic);
    $('#tUnder').classList.toggle('on', !!it.underline);
    $$('.alignBtn').forEach(b => b.classList.toggle('on', b.dataset.align === it.align));
    $('#tSpacing').value = it.spacing || 0;  $('#tSpVal').textContent = (it.spacing || 0) + 'px';
    $('#tLineH').value = it.lineH || 1.3;    $('#tLhVal').textContent = (it.lineH || 1.3).toFixed(2);
  }
  if (isI) {
    $('#imgWidth').value = it.w;      $('#imgWVal').textContent = Math.round(it.w) + '%';
    $('#imgOpacity').value = it.opacity; $('#imgOVal').textContent = Math.round(it.opacity * 100) + '%';
    $('#imgRadius').value = it.radius || 0; $('#imgRVal').textContent = (it.radius || 0) + 'px';
  }
}

/* ============================================================
   STAGE INTERACTIONS — drag / resize / rotate / edit
   ============================================================ */
function startTransform(mode, el, e) {
  const it = itemById(el.dataset.id);
  if (!it) return;
  const r = stageEl.getBoundingClientRect();
  const cx = r.left + it.x / 100 * r.width;
  const cy = r.top + it.y / 100 * r.height;
  drag = {
    mode, el, it,
    startX: e.clientX, startY: e.clientY,
    ox: it.x, oy: it.y, ow: it.w, os: it.size, orot: it.rot || 0,
    cx, cy,
    sd: Math.hypot(e.clientX - cx, e.clientY - cy) || 1,
    sa: Math.atan2(e.clientY - cy, e.clientX - cx) * 180 / Math.PI,
    moved: false
  };
  window.addEventListener('pointermove', onTransformMove);
  window.addEventListener('pointerup', onTransformUp, { once: true });
}

function onTransformMove(e) {
  if (!drag) return;
  const it = drag.it;
  drag.moved = true;
  const r = stageEl.getBoundingClientRect();

  if (drag.mode === 'drag') {
    it.x = clamp(drag.ox + (e.clientX - drag.startX) / r.width * 100, -10, 110);
    it.y = clamp(drag.oy + (e.clientY - drag.startY) / r.height * 100, -10, 110);
  } else if (drag.mode === 'resize') {
    const dist = Math.hypot(e.clientX - drag.cx, e.clientY - drag.cy);
    const f = clamp(dist / drag.sd, 0.15, 6);
    if (it.type === 'text') {
      it.size = clamp(Math.round(drag.os * f), 8, 200);
      it.w = clamp(drag.ow * f, 6, 100);
    } else {
      it.w = clamp(drag.ow * f, 4, 140);
    }
    syncPanels();
  } else if (drag.mode === 'rotate') {
    const ang = Math.atan2(e.clientY - drag.cx0 || 0, 0); // unused safeguard
    const a = Math.atan2(e.clientY - drag.cy, e.clientX - drag.cx) * 180 / Math.PI;
    it.rot = Math.round(drag.orot + (a - drag.sa));
  }
  syncSelected();
}

function onTransformUp() {
  window.removeEventListener('pointermove', onTransformMove);
  if (drag && drag.moved) pushHistory();
  drag = null;
}

stageEl.addEventListener('pointerdown', e => {
  const handle = e.target.closest('.handle');
  const itemElm = e.target.closest('.item');

  if (handle && itemElm) {
    e.preventDefault();
    startTransform(handle.classList.contains('h-rot') ? 'rotate' : 'resize', itemElm, e);
    return;
  }
  if (itemElm) {
    if (e.target.isContentEditable) return;   // typing — don't drag
    const it = itemById(itemElm.dataset.id);
    if (!it) return;
    select(it, { tab: false });
    e.preventDefault();
    startTransform('drag', itemElm, e);
  } else {
    select(null);
  }
});

stageEl.addEventListener('dblclick', e => {
  const el = e.target.closest('.item');
  if (el) {
    const it = itemById(el.dataset.id);
    if (it && it.type === 'text') {
      el.contentEditable = 'true';
      el.focus();
      // place caret at the end
      const rg = document.createRange(); rg.selectNodeContents(el); rg.collapse(false);
      const s = getSelection(); s.removeAllRanges(); s.addRange(rg);
    }
    return;
  }
  // double-click empty canvas → new text box right there
  const r = stageEl.getBoundingClientRect();
  const x = clamp((e.clientX - r.left) / r.width * 100, 8, 92);
  const y = clamp((e.clientY - r.top) / r.height * 100, 6, 94);
  addTextBox(x, y);
});

/* ============================================================
   EDITOR ACTIONS
   ============================================================ */
function addTextBox(x = 50, y = 50) {
  const c = current ? current.theme.c : THEMES['royal-gold'].c;
  const it = T('Double-click to edit', {
    x, y, size: 20, font: c.serif, color: c.text, w: 70
  });
  state.items.push(it);
  renderAll();
  select(it);
  activateTab('text');
  pushHistory();
}

function addSticker(def, url) {
  const it = P(url, { w: def.w, ratio: def.ratio });
  state.items.push(it);
  renderAll();
  select(it);
  pushHistory();
}

function deleteSelected() {
  const it = selected();
  if (!it) return;
  state.items = state.items.filter(i => i.id !== it.id);
  selectedId = null;
  renderAll();
  pushHistory();
}

function duplicateSelected() {
  const it = selected();
  if (!it) return;
  const copy = JSON.parse(JSON.stringify(it));
  copy.id = uid();
  copy.x = clamp(it.x + 5, 2, 98);
  copy.y = clamp(it.y + 5, 2, 98);
  state.items.push(copy);
  renderAll();
  select(copy);
  pushHistory();
}

function moveSelected(dir) {
  const it = selected();
  if (!it) return;
  const i = state.items.indexOf(it);
  state.items.splice(i, 1);
  state.items.splice(dir === 'front' ? state.items.length : 0, 0, it);
  renderAll();
  pushHistory();
}

/* ============================================================
   PANEL EVENT BINDINGS
   ============================================================ */
function bindTextPanel() {
  const withText = (fn, hist = true) => () => {
    const it = selected();
    if (!it || it.type !== 'text') return;
    fn(it);
    syncSelected();
    if (hist) historySoon();
  };

  $('#tContent').addEventListener('input', withText(it => {
    it.text = $('#tContent').value;
    const el = itemElOf(it);
    if (el) el.textContent = it.text;
  }, false));

  $('#tFont').addEventListener('change', withText(it => { it.font = $('#tFont').value; }));
  $('#tColor').addEventListener('input', withText(it => { it.color = $('#tColor').value; }));
  $('#tSize').addEventListener('input', withText(it => {
    it.size = +$('#tSize').value;
    $('#tSizeVal').textContent = it.size + 'px';
  }));

  $('#tBold').addEventListener('click', () => {
    const it = selected(); if (!it || it.type !== 'text') return;
    it.weight = (it.weight || 400) >= 600 ? 400 : 600;
    $('#tBold').classList.toggle('on', it.weight >= 600);
    syncSelected(); historySoon();
  });
  $('#tItalic').addEventListener('click', () => {
    const it = selected(); if (!it || it.type !== 'text') return;
    it.italic = !it.italic;
    $('#tItalic').classList.toggle('on', it.italic);
    syncSelected(); historySoon();
  });
  $('#tUnder').addEventListener('click', () => {
    const it = selected(); if (!it || it.type !== 'text') return;
    it.underline = !it.underline;
    $('#tUnder').classList.toggle('on', it.underline);
    syncSelected(); historySoon();
  });
  $$('.alignBtn').forEach(b => b.addEventListener('click', () => {
    const it = selected(); if (!it || it.type !== 'text') return;
    it.align = b.dataset.align;
    $$('.alignBtn').forEach(x => x.classList.toggle('on', x === b));
    syncSelected(); historySoon();
  }));

  $('#tSpacing').addEventListener('input', withText(it => {
    it.spacing = +$('#tSpacing').value;
    $('#tSpVal').textContent = it.spacing + 'px';
  }));
  $('#tLineH').addEventListener('input', withText(it => {
    it.lineH = +$('#tLineH').value;
    $('#tLhVal').textContent = it.lineH.toFixed(2);
  }));

  $('#addTextBtn').addEventListener('click', () => addTextBox());
  $('#addTextTop').addEventListener('click', () => addTextBox());
}

function bindBgPanel() {
  $('#bgColor').addEventListener('input', () => {
    if (!state) return;
    state.bg.css = $('#bgColor').value;
    state.bg.image = null;
    applyBg(); historySoon();
  });

  const presets = $('#bgPresets');
  BG_PRESETS.forEach(css => {
    const b = document.createElement('button');
    b.style.background = css;
    b.title = 'Apply gradient';
    b.addEventListener('click', () => {
      state.bg.css = css;
      state.bg.image = null;
      $('#bgColor').value = '#ffffff';
      applyBg(); pushHistory();
    });
    presets.appendChild(b);
  });

  $('#bgUploadBtn').addEventListener('click', () => $('#fileBg').click());
  $('#bgRemoveImg').addEventListener('click', () => {
    state.bg.image = null; applyBg(); pushHistory(); toast('Background image removed');
  });
  $('#bgResetBtn').addEventListener('click', () => {
    if (current) {
      state.bg = JSON.parse(JSON.stringify(current.originalBg));
      applyBg(); pushHistory(); toast('Template background restored');
    }
  });

  $('#fileBg').addEventListener('change', e => {
    const f = e.target.files[0];
    e.target.value = '';
    if (!f || !state) return;
    const rd = new FileReader();
    rd.onload = () => {
      state.bg.image = rd.result;
      applyBg(); pushHistory(); toast('Background image added 🖼');
    };
    rd.readAsDataURL(f);
  });
}

function buildStickerGrid(theme) {
  const g = $('#stickerGrid');
  g.innerHTML = '';
  STICKERS.forEach(def => {
    const url = def.make(theme.c);
    const b = document.createElement('button');
    b.className = 'sticker';
    b.title = def.name;
    b.innerHTML = `<img src="${url}" alt="${def.name}"><span>${def.name}</span>`;
    b.addEventListener('click', () => addSticker(def, url));
    g.appendChild(b);
  });
}

function bindImagePanel() {
  $('#imgUploadBtn').addEventListener('click', () => $('#fileImage').click());
  $('#fileImage').addEventListener('change', e => {
    const f = e.target.files[0];
    e.target.value = '';
    if (!f || !state) return;
    const rd = new FileReader();
    rd.onload = () => {
      const img = new Image();
      img.onload = () => {
        const it = P(rd.result, {
          w: 46, ratio: img.naturalHeight / img.naturalWidth || 1
        });
        state.items.push(it);
        renderAll(); select(it); pushHistory();
        activateTab('images');
        toast('Photo added — drag to position 📸');
      };
      img.src = rd.result;
    };
    rd.readAsDataURL(f);
  });

  const withImg = fn => () => {
    const it = selected();
    if (!it || it.type !== 'image') return;
    fn(it);
    syncSelected();
    historySoon();
  };
  $('#imgWidth').addEventListener('input', withImg(it => {
    it.w = +$('#imgWidth').value;
    $('#imgWVal').textContent = Math.round(it.w) + '%';
  }));
  $('#imgOpacity').addEventListener('input', withImg(it => {
    it.opacity = +$('#imgOpacity').value;
    $('#imgOVal').textContent = Math.round(it.opacity * 100) + '%';
  }));
  $('#imgRadius').addEventListener('input', withImg(it => {
    it.radius = +$('#imgRadius').value;
    $('#imgRVal').textContent = it.radius + 'px';
  }));
  $('#imgFlip').addEventListener('click', withImg(it => {
    it.flip = !it.flip;
    syncSelected(); historySoon();
  }));
}

function bindSelActions() {
  $('#actDup').addEventListener('click', duplicateSelected);
  $('#actDel').addEventListener('click', deleteSelected);
  $('#actFront').addEventListener('click', () => moveSelected('front'));
  $('#actBack').addEventListener('click', () => moveSelected('back'));
}

function bindTabs() {
  $$('.tab').forEach(b => b.addEventListener('click', () => activateTab(b.dataset.tab)));
}

/* ============================================================
   KEYBOARD SHORTCUTS
   ============================================================ */
document.addEventListener('keydown', e => {
  if ($('#page-editor').hidden) return;
  if (e.target.closest('input, textarea, select, [contenteditable="true"]')) return;

  const it = selected();
  const k = e.key.toLowerCase();

  if ((e.key === 'Delete' || e.key === 'Backspace') && it) { e.preventDefault(); deleteSelected(); }
  else if ((e.ctrlKey || e.metaKey) && !e.shiftKey && k === 'z') { e.preventDefault(); undo(); }
  else if ((e.ctrlKey || e.metaKey) && (k === 'y' || (e.shiftKey && k === 'z'))) { e.preventDefault(); redo(); }
  else if (e.key === 'Escape') { select(null); }
  else if (e.key.startsWith('Arrow') && it) {
    e.preventDefault();
    const d = e.shiftKey ? 2 : 0.5;
    if (e.key === 'ArrowLeft')  it.x -= d;
    if (e.key === 'ArrowRight') it.x += d;
    if (e.key === 'ArrowUp')    it.y -= d;
    if (e.key === 'ArrowDown')  it.y += d;
    syncSelected(); historySoon();
  }
});

/* ============================================================
   DOWNLOAD — PNG / PDF
   ============================================================ */
async function captureStage() {
  select(null);
  const oldT = stageEl.style.transform;
  stageEl.style.transform = 'none';
  try {
    if (document.fonts && document.fonts.ready) await document.fonts.ready;
    return await html2canvas(stageEl, {
      scale: 2, backgroundColor: null, logging: false, useCORS: true
    });
  } finally {
    stageEl.style.transform = oldT;
    fitStage();
  }
}

function safeName() {
  const n = (current && current.tpl.name ? current.tpl.name : 'invitation')
    .replace(/[^\w\-]+/g, '-');
  return 'Mayura-' + n;
}

async function downloadPNG() {
  if (typeof html2canvas === 'undefined') {
    toast('Exporter could not load — please check your internet connection and reload.', 'err');
    return;
  }
  const btn = $('#dlPng');
  btn.disabled = true; toast('Preparing PNG…');
  try {
    const canvas = await captureStage();
    const a = document.createElement('a');
    a.download = safeName() + '.png';
    a.href = canvas.toDataURL('image/png');
    a.click();
    toast('Invitation downloaded as PNG ✅');
  } catch (err) {
    toast('Export failed: ' + err.message, 'err');
  } finally {
    btn.disabled = false;
  }
}

async function downloadPDF() {
  if (!window.jspdf || !window.jspdf.jsPDF) {
    toast('PDF exporter could not load — please check your internet connection and reload.', 'err');
    return;
  }
  const btn = $('#dlPdf');
  btn.disabled = true; toast('Preparing PDF…');
  try {
    const canvas = await captureStage();
    const { jsPDF } = window.jspdf;
    const pdf = new jsPDF({ orientation: 'portrait', unit: 'px', format: [canvas.width, canvas.height] });
    pdf.addImage(canvas.toDataURL('image/png'), 'PNG', 0, 0, canvas.width, canvas.height);
    pdf.save(safeName() + '.pdf');
    toast('Invitation downloaded as PDF ✅');
  } catch (err) {
    toast('Export failed: ' + err.message, 'err');
  } finally {
    btn.disabled = false;
  }
}

/* ============================================================
   STAGE SCALING (responsive)
   ============================================================ */
function fitStage() {
  if ($('#page-editor').hidden) return;
  const area = $('#stageArea');
  const availW = area.clientWidth - 40;
  const availH = area.clientHeight - 56;
  if (availW <= 0 || availH <= 0) return;
  const s = clamp(Math.min(availW / W, availH / H), 0.3, 1.05);
  stageEl.style.transform = `scale(${s})`;
  stageEl.style.setProperty('--s', s);
  const sc = $('#stageScaler');
  sc.style.width = W * s + 'px';
  sc.style.height = H * s + 'px';
}

/* ============================================================
   TEMPLATE GALLERY
   ============================================================ */
function fillMini(mini, tplState) {
  mini.style.background = tplState.bg.image
    ? `url("${tplState.bg.image}") center / cover no-repeat`
    : tplState.bg.css;
  tplState.items.forEach((it, i) => {
    const el = itemEl(it, true);
    el.style.zIndex = i + 1;
    mini.appendChild(el);
  });
}

function scaleMinis() {
  $$('.tcard .thumb').forEach(th => {
    const mini = th.querySelector('.mini-stage');
    if (mini && th.clientWidth) mini.style.transform = `scale(${th.clientWidth / W})`;
  });
}

function renderTemplateGrid(themeKey) {
  const th = THEMES[themeKey];
  const list = getTemplates(themeKey);
  const grid = $('#templateGrid');
  grid.innerHTML = '';
  $('#tplTitle').textContent = th.label + ' Invitation Templates';
  $('#tplSub').textContent = th.desc + ` · ${list.length} designs · click “Choose Template” to start editing`;

  list.forEach((tpl, i) => {
    const card = document.createElement('div');
    card.className = 'tcard';
    card.innerHTML =
      `<div class="thumb"><div class="mini-stage"></div></div>
       <div class="tmeta">
         <h3>${tpl.name}</h3>
         <button class="choose" data-i="${i}">Choose Template</button>
       </div>`;
    fillMini(card.querySelector('.mini-stage'), tpl.state);
    grid.appendChild(card);
  });
  requestAnimationFrame(scaleMinis);
}

 $('#templateGrid').addEventListener('click', e => {
  const btn = e.target.closest('.choose');
  const card = e.target.closest('.tcard');
  if (!card) return;
  const i = btn ? btn.dataset.i : (e.target.closest('.thumb') ? 0 : null);
  if (i === null) return;
  const m = location.hash.match(/^#\/templates\/([a-z0-9-]+)/i);
  if (m) location.hash = `#/editor/${m[1]}/${i}`;
});

/* ============================================================
   EDITOR OPEN / CLOSE
   ============================================================ */
function openEditor(themeKey, idx) {
  const th = THEMES[themeKey];
  const list = getTemplates(themeKey);
  const tpl = list[clamp(idx, 0, list.length - 1)];
  current = { themeKey, theme: th, tpl, originalBg: JSON.parse(JSON.stringify(tpl.state.bg)) };

  state = JSON.parse(JSON.stringify(tpl.state));
  selectedId = null;
  histStack = []; histIdx = -1;
  pushHistory();

  $('#edTitle').textContent = tpl.name;
  $('#edTheme').textContent = th.label + ' style';

  buildStickerGrid(th);
  activateTab('text');
  $('#previewBtn').textContent = '👁 Preview';
  stageEl.classList.remove('previewing');

  renderAll();
  fitStage();
}

function togglePreview() {
  const on = stageEl.classList.toggle('previewing');
  $('#previewBtn').textContent = on ? '✎ Edit' : '👁 Preview';
  toast(on ? 'Preview mode — this is exactly how it will print' : 'Back to editing');
}

/* ============================================================
   ROUTER  (#/ → home · #/templates/:theme · #/editor/:theme/:i)
   ============================================================ */
function route() {
  const h = location.hash;
  const mt = h.match(/^#\/templates\/([a-z0-9-]+)/i);
  const me = h.match(/^#\/editor\/([a-z0-9-]+)\/(\d+)/i);
  const show = id => {
    ['page-home', 'page-templates', 'page-editor'].forEach(p => { $('#' + p).hidden = (p !== id); });
    window.scrollTo({ top: 0 });
  };
  if (me && THEMES[me[1]]) { show('page-editor'); openEditor(me[1], +me[2]); }
  else if (mt && THEMES[mt[1]]) { show('page-templates'); renderTemplateGrid(mt[1]); }
  else show('page-home');
}

/* ============================================================
   INIT
   ============================================================ */
function init() {
  // font selector options
  const sel = $('#tFont');
  FONTS.forEach(f => {
    const o = document.createElement('option');
    o.value = o.textContent = f;
    o.style.fontFamily = `'${f}'`;
    sel.appendChild(o);
  });

  // theme chips → gradient background + navigation
  $$('.theme-chip').forEach(ch => {
    const th = THEMES[ch.dataset.theme];
    if (!th) return;
    ch.style.background = `linear-gradient(135deg, ${th.c.bg1}, ${th.c.bg2})`;
    ch.style.setProperty('--chip-accent', th.c.accent);
    ch.addEventListener('click', () => { location.hash = '#/templates/' + ch.dataset.theme; });
  });

  // navigation buttons
  $('#tplBack').addEventListener('click', () => { location.hash = '#/'; });
  $('#edBack').addEventListener('click', () => {
    location.hash = current ? '#/templates/' + current.themeKey : '#/';
  });
  $('#undoBtn').addEventListener('click', undo);
  $('#redoBtn').addEventListener('click', redo);
  $('#previewBtn').addEventListener('click', togglePreview);
  $('#dlPng').addEventListener('click', downloadPNG);
  $('#dlPdf').addEventListener('click', downloadPDF);

  bindTabs();
  bindTextPanel();
  bindBgPanel();
  bindImagePanel();
  bindSelActions();

  window.addEventListener('hashchange', route);
  window.addEventListener('resize', () => { fitStage(); scaleMinis(); });

  route();
}

init();
})();

// popup


document.addEventListener("DOMContentLoaded", function () {

    const openBtn = document.getElementById("openMayuraForm");
    const closeBtn = document.getElementById("closeMayuraForm");
    const modal = document.getElementById("mayuraModal");
    const form = document.getElementById("mayuraInvitationForm");

    if (!openBtn || !closeBtn || !modal || !form) return;

    // OPEN POPUP
    openBtn.addEventListener("click", function () {
        modal.classList.add("active");
        document.body.style.overflow = "hidden";
    });

    // CLOSE POPUP
    function closePopup() {
        modal.classList.remove("active");
        document.body.style.overflow = "";
    }

    closeBtn.addEventListener("click", closePopup);

    // OUTSIDE CLICK
    modal.addEventListener("click", function (e) {
        if (e.target === modal) {
            closePopup();
        }
    });

    // ESCAPE KEY
    document.addEventListener("keydown", function (e) {
        if (e.key === "Escape" && modal.classList.contains("active")) {
            closePopup();
        }
    });

    // FORM SUBMIT
    form.addEventListener("submit", function (e) {
        e.preventDefault();

        if (!form.reportValidity()) return;

        alert("Thank you! Your details have been submitted successfully.");

        form.reset();
        closePopup();
    });

});

