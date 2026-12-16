(() => {
  "use strict";

  const WEDDING_DATE_ISO = "2027-01-25T10:30:00+05:30";
  const RSVP_STORAGE_KEY = "kevin_eldin_rsvp_v1";
  // Paste your deployed Google Apps Script Web App URL below to collect RSVPs in Google Sheets + Email:
  const GOOGLE_SCRIPT_URL = "PASTE_YOUR_GOOGLE_APPS_SCRIPT_WEB_APP_URL_HERE";

  const GALLERY_ITEMS = [
    {
      src: "assets/hero-couple.jpg",
      alt: "Kevin and Eldin standing together at golden hour",
      caption: "Kevin & Eldin — Two hearts, one beautiful journey."
    },
    {
      src: "assets/st-johns-church.jpg",
      alt: "St. Johns Puthenpally, Chingavanam",
      caption: "St. Johns Puthenpally, Chingavanam — Monday, 25 January 2027."
    },
    {
      src: "assets/wedding-rings.jpg",
      alt: "Two gold wedding rings on a blush velvet cushion",
      caption: "A Beautiful Beginning — Two hearts, one promise."
    }
  ];

  // =========================================================================
  // Toast Utility
  // =========================================================================
  const toastEl = document.getElementById("toast");
  let toastTimer = null;

  function showToast(message) {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.classList.remove("show");
    }, 3000);
  }

  // =========================================================================
  // Live Countdown Timer
  // =========================================================================
  const cdDays = document.getElementById("cdDays");
  const cdHours = document.getElementById("cdHours");
  const cdMinutes = document.getElementById("cdMinutes");
  const cdSeconds = document.getElementById("cdSeconds");
  const targetTimestamp = new Date(WEDDING_DATE_ISO).getTime();

  function pad(num) {
    return String(Math.max(0, num)).padStart(2, "0");
  }

  function updateCountdown() {
    const diff = targetTimestamp - Date.now();
    if (diff <= 0) {
      cdDays.textContent = "00";
      cdHours.textContent = "00";
      cdMinutes.textContent = "00";
      cdSeconds.textContent = "00";
      return;
    }

    const totalSeconds = Math.floor(diff / 1000);
    const days = Math.floor(totalSeconds / 86400);
    const hours = Math.floor((totalSeconds % 86400) / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;

    cdDays.textContent = pad(days);
    cdHours.textContent = pad(hours);
    cdMinutes.textContent = pad(minutes);
    cdSeconds.textContent = pad(seconds);
  }

  updateCountdown();
  setInterval(updateCountdown, 1000);

  // =========================================================================
  // Pill Navigation, Offset Smooth Scroll & Deterministic Scroll Spy
  // =========================================================================
  const pillNavSection = document.getElementById("pillNavSection");
  const navPills = Array.from(document.querySelectorAll(".nav-pill"));
  const sectionIds = ["invitation", "our-day", "gallery", "venue", "rsvp"];
  const sectionEls = sectionIds
    .map((id) => document.getElementById(id))
    .filter(Boolean);

  function setActivePillById(sectionId) {
    const match = navPills.find((p) => p.getAttribute("data-target") === sectionId);
    navPills.forEach((p) => p.classList.toggle("active", p === match));
  }

  function scrollToSection(sectionId) {
    const target = document.getElementById(sectionId);
    if (!target) return;

    if (sectionId === "invitation") {
      window.scrollTo({ top: 0, behavior: "smooth" });
      setActivePillById("invitation");
      return;
    }

    const navHeight = pillNavSection ? pillNavSection.offsetHeight : 72;
    const targetTop =
      target.getBoundingClientRect().top + window.scrollY - (navHeight + 18);

    window.scrollTo({
      top: Math.max(0, targetTop),
      behavior: "smooth"
    });
    setActivePillById(sectionId);
  }

  document.querySelectorAll('a[href^="#"]').forEach((link) => {
    link.addEventListener("click", (e) => {
      const href = link.getAttribute("href");
      if (!href || href === "#") return;
      const targetId = href.slice(1);
      if (!document.getElementById(targetId)) return;
      e.preventDefault();
      scrollToSection(targetId);
    });
  });

  function updateScrollState() {
    const navHeight = pillNavSection ? pillNavSection.offsetHeight : 72;
    const heroEl = document.getElementById("invitation");

    if (pillNavSection && heroEl) {
      const stuck = window.scrollY >= heroEl.offsetHeight - 4;
      pillNavSection.classList.toggle("is-stuck", stuck);
    }

    if (window.scrollY < 160) {
      setActivePillById("invitation");
      return;
    }

    const nearBottom =
      window.innerHeight + window.scrollY >=
      document.documentElement.scrollHeight - 40;
    if (nearBottom) {
      setActivePillById("rsvp");
      return;
    }

    const anchorY = window.scrollY + navHeight + 110;
    let currentId = "invitation";
    for (const sec of sectionEls) {
      if (sec.offsetTop <= anchorY) {
        currentId = sec.id;
      }
    }
    setActivePillById(currentId);
  }

  let scrollTicking = false;
  window.addEventListener(
    "scroll",
    () => {
      if (!scrollTicking) {
        window.requestAnimationFrame(() => {
          updateScrollState();
          scrollTicking = false;
        });
        scrollTicking = true;
      }
    },
    { passive: true }
  );

  updateScrollState();

  // =========================================================================
  // Hamburger Navigation Drawer
  // =========================================================================
  const menuToggle = document.getElementById("menuToggle");
  const navDrawer = document.getElementById("navDrawer");
  const drawerBackdrop = document.getElementById("drawerBackdrop");
  const drawerClose = document.getElementById("drawerClose");

  function openDrawer() {
    navDrawer.classList.add("open");
    drawerBackdrop.classList.add("open");
    navDrawer.setAttribute("aria-hidden", "false");
    menuToggle.setAttribute("aria-expanded", "true");
  }

  function closeDrawer() {
    navDrawer.classList.remove("open");
    drawerBackdrop.classList.remove("open");
    navDrawer.setAttribute("aria-hidden", "true");
    menuToggle.setAttribute("aria-expanded", "false");
  }

  menuToggle?.addEventListener("click", openDrawer);
  drawerClose?.addEventListener("click", closeDrawer);
  drawerBackdrop?.addEventListener("click", closeDrawer);

  navDrawer?.querySelectorAll("a, button").forEach((el) => {
    el.addEventListener("click", closeDrawer);
  });

  // =========================================================================
  // Add to Calendar (.ics Download)
  // =========================================================================
  const addToCalendarBtn = document.getElementById("addToCalendarBtn");
  addToCalendarBtn?.addEventListener("click", () => {
    const icsContent = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//Kevin & Eldin Wedding//EN",
      "BEGIN:VEVENT",
      "UID:kevin-eldin-wedding-20270125@celebration",
      "DTSTAMP:20261216T164200Z",
      "DTSTART;VALUE=DATE:20270125",
      "DTEND;VALUE=DATE:20270126",
      "SUMMARY:Wedding of Kevin & Eldin",
      "DESCRIPTION:Two hearts, one beautiful journey. Join us to celebrate the wedding of Kevin & Eldin.",
      "LOCATION:St. Johns Puthenpally, Chingavanam",
      "END:VEVENT",
      "END:VCALENDAR"
    ].join("\r\n");

    const blob = new Blob([icsContent], { type: "text/calendar;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "Kevin-and-Eldin-Wedding.ics";
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    showToast("Calendar invite downloaded.");
  });

  // =========================================================================
  // Modals & Photo Gallery Lightbox
  // =========================================================================
  let currentGalleryIndex = 0;
  const galleryModal = document.getElementById("galleryModal");
  const galleryActiveImg = document.getElementById("galleryActiveImg");
  const galleryActiveCaption = document.getElementById("galleryActiveCaption");
  const galleryThumbs = document.getElementById("galleryThumbs");

  function renderGallerySlide(index) {
    currentGalleryIndex = (index + GALLERY_ITEMS.length) % GALLERY_ITEMS.length;
    const item = GALLERY_ITEMS[currentGalleryIndex];
    galleryActiveImg.src = item.src;
    galleryActiveImg.alt = item.alt;
    galleryActiveCaption.textContent = item.caption;

    Array.from(galleryThumbs.children).forEach((thumb, idx) => {
      thumb.classList.toggle("active", idx === currentGalleryIndex);
    });
  }

  function buildGalleryThumbs() {
    if (!galleryThumbs) return;
    galleryThumbs.innerHTML = "";
    GALLERY_ITEMS.forEach((item, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "gallery-thumb";
      btn.setAttribute("aria-label", `View photo ${idx + 1}`);
      const img = document.createElement("img");
      img.src = item.src;
      img.alt = item.alt;
      btn.appendChild(img);
      btn.addEventListener("click", () => renderGallerySlide(idx));
      galleryThumbs.appendChild(btn);
    });
  }

  buildGalleryThumbs();

  function openModal(modalId) {
    const modal = document.getElementById(modalId);
    if (!modal) return;
    modal.hidden = false;
    document.body.style.overflow = "hidden";
  }

  function closeModal(modal) {
    if (!modal) return;
    modal.hidden = true;
    document.body.style.overflow = "";
  }

  function openGalleryAt(index = 0) {
    renderGallerySlide(index);
    openModal("galleryModal");
  }

  document.getElementById("viewGalleryBtn")?.addEventListener("click", () => openGalleryAt(2));
  document.getElementById("quickGalleryBtn")?.addEventListener("click", () => openGalleryAt(0));
  document.getElementById("galleryPrev")?.addEventListener("click", () => renderGallerySlide(currentGalleryIndex - 1));
  document.getElementById("galleryNext")?.addEventListener("click", () => renderGallerySlide(currentGalleryIndex + 1));

  document.querySelectorAll("[data-gallery-index]").forEach((el) => {
    const idx = Number(el.getAttribute("data-gallery-index")) || 0;
    el.addEventListener("click", () => openGalleryAt(idx));
    el.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        openGalleryAt(idx);
      }
    });
  });

  document.querySelectorAll("[data-modal]").forEach((trigger) => {
    trigger.addEventListener("click", () => {
      openModal(trigger.getAttribute("data-modal"));
    });
  });

  document.querySelectorAll("[data-close-modal]").forEach((btn) => {
    btn.addEventListener("click", () => {
      closeModal(document.getElementById(btn.getAttribute("data-close-modal")));
    });
  });

  document.querySelectorAll(".modal-backdrop").forEach((backdrop) => {
    backdrop.addEventListener("click", (e) => {
      if (e.target === backdrop) closeModal(backdrop);
    });
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      closeDrawer();
      document.querySelectorAll(".modal-backdrop:not([hidden])").forEach(closeModal);
    } else if (!galleryModal.hidden && e.key === "ArrowLeft") {
      renderGallerySlide(currentGalleryIndex - 1);
    } else if (!galleryModal.hidden && e.key === "ArrowRight") {
      renderGallerySlide(currentGalleryIndex + 1);
    }
  });

  // =========================================================================
  // Share Invitation
  // =========================================================================
  const shareInviteBtn = document.getElementById("shareInviteBtn");
  shareInviteBtn?.addEventListener("click", async () => {
    const shareData = {
      title: "Kevin & Eldin — Wedding Invitation",
      text: "You are cordially invited to celebrate the wedding of Kevin & Eldin on 25 January 2027 at St. Johns Puthenpally, Chingavanam.",
      url: window.location.href
    };

    if (navigator.share) {
      try {
        await navigator.share(shareData);
        return;
      } catch (err) {
        if (err && err.name === "AbortError") return;
      }
    }

    if (navigator.clipboard && navigator.clipboard.writeText) {
      try {
        await navigator.clipboard.writeText(window.location.href);
        showToast("Invitation link copied to clipboard!");
        return;
      } catch {
        // Fallback below
      }
    }

    showToast("Save or share this page with friends & family!");
  });

  // =========================================================================
  // Kindly RSVP Form Handling (Google Sheets + Email + localStorage backup)
  // =========================================================================
  const rsvpForm = document.getElementById("rsvpForm");
  const rsvpError = document.getElementById("rsvpError");
  const rsvpConfirmation = document.getElementById("rsvpConfirmation");
  const rsvpSummaryText = document.getElementById("rsvpSummaryText");
  const editRsvpBtn = document.getElementById("editRsvpBtn");
  const attendStatusEl = document.getElementById("attendStatus");
  const guestCountEl = document.getElementById("guestCount");
  const rsvpSubmitBtn = document.getElementById("rsvpSubmitBtn");
  const rsvpSubmitLabel = document.getElementById("rsvpSubmitLabel");

  function syncGuestCountField() {
    if (!attendStatusEl || !guestCountEl) return;
    const declined = attendStatusEl.value === "Regretfully Declines";
    guestCountEl.disabled = declined;
    if (declined) {
      guestCountEl.value = "";
    }
  }

  attendStatusEl?.addEventListener("change", syncGuestCountField);

  function showRsvpConfirmation(data) {
    const num = Number(data.guestCountNum) || 0;
    const guestLabel =
      data.attendStatus === "Joyfully Accepts" && num > 0
        ? ` (${num} ${num === 1 ? "Guest" : "Guests"})`
        : "";
    rsvpSummaryText.textContent = `${data.guestName} — ${data.attendStatus}${guestLabel}. We have noted your response!`;
    rsvpForm.hidden = true;
    rsvpConfirmation.hidden = false;
  }

  function hydrateSavedRsvp() {
    try {
      const saved = localStorage.getItem(RSVP_STORAGE_KEY);
      if (!saved) return;
      const data = JSON.parse(saved);
      if (data && data.guestName && data.attendStatus) {
        document.getElementById("guestName").value = data.guestName;
        document.getElementById("guestPhone").value = data.guestPhone || "";
        attendStatusEl.value = data.attendStatus;
        guestCountEl.value = data.guestCountNum ? String(data.guestCountNum) : "";
        document.getElementById("guestMessage").value = data.guestMessage || "";
        syncGuestCountField();
        showRsvpConfirmation(data);
      }
    } catch {
      // Ignore storage read issues
    }
  }

  hydrateSavedRsvp();

  rsvpForm?.addEventListener("submit", async (e) => {
    e.preventDefault();
    rsvpError.hidden = true;

    const guestName = document.getElementById("guestName").value.trim();
    const guestPhone = document.getElementById("guestPhone").value.trim();
    const attendStatus = attendStatusEl.value;
    const rawCount = guestCountEl.value;
    const guestMessage = document.getElementById("guestMessage").value.trim();

    if (!guestName) {
      rsvpError.textContent = "Please enter your full name.";
      rsvpError.hidden = false;
      return;
    }

    if (!guestPhone) {
      rsvpError.textContent = "Please enter your mobile number.";
      rsvpError.hidden = false;
      return;
    }

    if (!attendStatus) {
      rsvpError.textContent = "Please select whether you will attend.";
      rsvpError.hidden = false;
      return;
    }

    const isAttending = attendStatus === "Joyfully Accepts";
    if (isAttending && !rawCount) {
      rsvpError.textContent = "Please select the number of guests attending.";
      rsvpError.hidden = false;
      return;
    }

    const guestCountNum = isAttending ? Number(rawCount) : 0;
    const guestCountLabel = isAttending
      ? `${guestCountNum} ${guestCountNum === 1 ? "Guest" : "Guests"}`
      : "0 Guests";

    const payload = {
      guestName,
      guestPhone,
      attendStatus,
      guestCount: guestCountLabel,
      guestCountNum,
      guestMessage,
      submittedAt: new Date().toISOString()
    };

    const isEndpointConfigured =
      GOOGLE_SCRIPT_URL &&
      !GOOGLE_SCRIPT_URL.includes("PASTE_YOUR_GOOGLE_APPS_SCRIPT");

    if (isEndpointConfigured) {
      rsvpSubmitBtn.disabled = true;
      if (rsvpSubmitLabel) rsvpSubmitLabel.textContent = "Sending RSVP...";

      try {
        const response = await fetch(GOOGLE_SCRIPT_URL, {
          method: "POST",
          headers: {
            "Content-Type": "text/plain;charset=utf-8"
          },
          body: JSON.stringify(payload)
        });

        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`);
        }
      } catch (err) {
        rsvpError.textContent =
          "Could not reach the RSVP server. Please check your internet connection and try again.";
        rsvpError.hidden = false;
        rsvpSubmitBtn.disabled = false;
        if (rsvpSubmitLabel) rsvpSubmitLabel.textContent = "Submit RSVP";
        return;
      }

      rsvpSubmitBtn.disabled = false;
      if (rsvpSubmitLabel) rsvpSubmitLabel.textContent = "Submit RSVP";
    } else {
      console.warn(
        "GOOGLE_SCRIPT_URL is not configured yet. RSVP saved only in browser localStorage."
      );
    }

    try {
      localStorage.setItem(RSVP_STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage write errors
    }

    showRsvpConfirmation(payload);
    showToast(
      isEndpointConfigured
        ? "Thank you! Your RSVP has been recorded."
        : "Saved locally (connect Google Sheet URL to collect all guest RSVPs)."
    );
  });

  editRsvpBtn?.addEventListener("click", () => {
    rsvpConfirmation.hidden = true;
    rsvpForm.hidden = false;
    syncGuestCountField();
  });
})();

