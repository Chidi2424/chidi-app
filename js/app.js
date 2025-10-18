// Smooth scroll for in-page links with customizable duration
const scrollDuration = 300; // 2 seconds

document.addEventListener("click", (e) => {
  const link = e.target.closest('a[href^="#"]');
  if (!link) return; // ignore non-anchor clicks

  const target = document.querySelector(link.getAttribute("href"));
  if (!target) return; // ignore invalid links

  e.preventDefault();

  const startY = window.pageYOffset;
  const targetY = target.getBoundingClientRect().top + window.pageYOffset;
  const startTime = performance.now();

  const easeInOutQuad = (t) => (t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t);

  const scroll = (currentTime) => {
    const elapsed = currentTime - startTime;
    const progress = Math.min(elapsed / scrollDuration, 1);
    const ease = easeInOutQuad(progress);

    window.scrollTo(0, startY + (targetY - startY) * ease);

    if (progress < 1) requestAnimationFrame(scroll);
  };

  requestAnimationFrame(scroll);
});

// Mobile menu toggle
const menuToggle = document.getElementById("menu-toggle");
// const menuToggle = document.getElementById("menu-toggle-admin");
const navLinks = document.getElementById("nav-links");
const menuIcon = menuToggle.querySelector("ion-icon");

// Listen for clicks on the menu icon
menuToggle.addEventListener("click", () => {
  // Toggle the open class to show/hide nav
  navLinks.classList.toggle("open");

  // Change the icon when menu opens or closes
  if (navLinks.classList.contains("open")) {
    menuIcon.setAttribute("name", "close-outline");
  } else {
    menuIcon.setAttribute("name", "menu-outline");
  }
});

// Filter Functionality for Archives
const filterButtons = document.querySelectorAll(".filter-btn");
const archiveCards = document.querySelectorAll(".archive-card");
const dateInput = document.getElementById("filter-date-input");

filterButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    // Activate current button
    filterButtons.forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");

    const type = btn.dataset.type;
    archiveCards.forEach((card) => {
      const matchType = type === "all" || card.dataset.type === type;
      card.style.display = matchType ? "block" : "none";
    });
  });
});

dateInput.addEventListener("change", (e) => {
  const selectedDate = e.target.value;
  archiveCards.forEach((card) => {
    const cardDate = card.dataset.date;
    card.style.display =
      !selectedDate || cardDate === selectedDate ? "block" : "none";
  });
});

// === ARCHIVE TOGGLE FUNCTIONALITY ===
const archiveToggle = document.querySelector(".archive-toggle");
const archivesSection = document.getElementById("archives");

archiveToggle.addEventListener("click", () => {
  const isVisible = archivesSection.classList.toggle("show");
  archivesSection.classList.toggle("hidden", !isVisible);

  archiveToggle.querySelector("p").textContent = isVisible
    ? "Hide Archives"
    : "View Archives";
});
document.addEventListener("DOMContentLoaded", () => {
  // Homepage fetch/display: use local helper functions so we don't rely on admin script
  const API_BASE = "https://csc-dept-backend.onrender.com/api";

  async function checkRes(res) {
    if (!res.ok) throw new Error(await res.text());
    return res.json();
  }

  function getAnnouncements() {
    return fetch(`${API_BASE}/announcements`)
      .then(checkRes)
      .catch(() => []);
  }
  function getEvents() {
    return fetch(`${API_BASE}/events`)
      .then(checkRes)
      .catch(() => []);
  }
  function getAnnouncementArchives() {
    return fetch(`${API_BASE}/announcements/archived`)
      .then(checkRes)
      .catch(() => []);
  }

  getAnnouncements().then(displayAnnouncements);
  getEvents().then(displayEvents);
  getAnnouncementArchives().then(displayArchives);
});

// Replace broken event images with a placeholder to avoid empty areas
// Add displayEvents here (keeps simple public layout and adds img)
function displayEvents(list) {
  const container = document.getElementById("events-list");
  if (!container) return;
  container.innerHTML = "";
  list.forEach((ev) => {
    const title = pickField(ev, ["title", "eventTitle", "name"]);
    const date = pickField(ev, ["date", "eventDate", "createdAt"]);
    const time = pickField(ev, ["time", "eventTime"]);
    const venue = pickField(ev, ["venue", "location"]);
    const description = pickField(ev, ["description", "body", "details"]);
    const imageUrl = (ev.images && ev.images.length && ev.images[0].url) ? ev.images[0].url : "img/post.jpg";

    const card = document.createElement("div");
    card.className = "event card";
    card.innerHTML = `
      <div class="event-media"><img class="event-img" src="${imageUrl}" alt="${title}"/></div>
      <div class="event-content">
        <h3>${title}</h3>
        <small>${formatDate(date)}${time ? " | " + time : ""}${
      venue ? " | " + venue : ""
    }</small>
        <p>${description}</p>
        <button class="toggle-payload">Show payload</button>
        <pre class="raw-payload" style="display:none; background:#f7f7f7; padding:8px; overflow:auto;">${JSON.stringify(
          ev,
          null,
          2
        )}</pre>
      </div>
    `;
    const toggle = card.querySelector(".toggle-payload");
    const pre = card.querySelector(".raw-payload");
    toggle.addEventListener("click", () => {
      const shown = pre.style.display !== "none";
      pre.style.display = shown ? "none" : "block";
      toggle.textContent = shown ? "Show payload" : "Hide payload";
    });
    container.appendChild(card);
  });
}

// Replace broken event images with a placeholder to avoid empty areas
window.addEventListener('load', () => {
  document.querySelectorAll('.event-img').forEach(img => {
    img.addEventListener('error', () => {
      console.warn('Event image failed to load, replacing with placeholder:', img.src);
      img.src = 'img/post.jpg';
    });
    // if already failed to load (cached), check naturalWidth
    if (img.naturalWidth === 0) img.dispatchEvent(new Event('error'));
  });
});
