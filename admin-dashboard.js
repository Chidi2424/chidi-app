const API_BASE = "https://csc-dept-backend.onrender.com/api"; // central base URL for API

// Toggle: when false, admin CRUD actions will NOT update the public homepage DOM
// Set to true only if you want admin actions to immediately refresh homepage sections
const UPDATE_HOMEPAGE_ON_ADMIN_CRUD = false;

// Wait for DOM to load
document.addEventListener("DOMContentLoaded", () => {
  let authToken = localStorage.getItem("authToken");
  let autoLogoutTimer = null;

  // Navigation logic
  function showSection(sectionId) {
    document
      .querySelectorAll("main section")
      .forEach((sec) => (sec.style.display = "none"));
    document.getElementById(sectionId).style.display = "block";
    document.getElementById("breadcrumb").textContent = sectionId.replace(
      "-section",
      ""
    );
  }

  // Login logic
  document
    .getElementById("login-form")
    .addEventListener("submit", async (e) => {
      e.preventDefault();
      const username = document.getElementById("username").value;
      const password = document.getElementById("password").value;
      try {
        const res = await fetch(
          `https://csc-dept-backend.onrender.com/api/Admin/login`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ username, password }),
          }
        );
        const data = await res.json();
        if (res.ok && data.token) {
          authToken = data.token;
          localStorage.setItem("authToken", authToken);
          document.getElementById("login-section").style.display = "none";
          document.getElementById("dashboard-section").style.display = "block";
          showSection("announcements-section");
          startAutoLogout();
          loadAnnouncements();
        } else {
          document.getElementById("login-error").textContent =
            data.message || "Login failed!";
        }
      } catch (err) {
        document.getElementById("login-error").textContent =
          "Network/server error: " + err.message;
      }
    });

  // Auto logout after 30 mins
  function startAutoLogout() {
    if (autoLogoutTimer) clearTimeout(autoLogoutTimer);
    autoLogoutTimer = setTimeout(() => {
      localStorage.removeItem("authToken");
      window.location.reload();
    }, 30 * 60 * 1000);
  }
  document.getElementById("logout-btn").onclick = () => {
    localStorage.removeItem("authToken");
    window.location.reload();
  };

  // Navigation
  document.getElementById("nav-announcements").onclick = () => {
    showSection("announcements-section");
    loadAnnouncements();
  };
  document.getElementById("nav-events").onclick = () => {
    showSection("events-section");
    loadEvents();
  };
  document.getElementById("nav-archive").onclick = () => {
    showSection("archive-section");
    loadArchive();
  };

  // ... rest of your CRUD/event/archive code

  // On page load: check auth
  if (authToken) {
    document.getElementById("login-section").style.display = "none";
    document.getElementById("dashboard-section").style.display = "block";
    showSection("announcements-section");
    startAutoLogout();
    loadAnnouncements();
  }
});

// --- CRUD operations (single, consistent implementations) ---

// Helper: check response and parse JSON or throw
async function checkRes(res) {
  const text = await res.text();
  try {
    const json = text ? JSON.parse(text) : {};
    if (!res.ok) throw json;
    return json;
  } catch (err) {
    // if parsing failed, include raw text
    if (!res.ok) throw { message: text || res.statusText };
    return {};
  }
}

// Helper to safely pick common field names used by different backends
function pickField(obj, keys) {
  for (const k of keys)
    if (obj && obj[k] !== undefined && obj[k] !== null) return obj[k];
  return "";
}

function formatDate(val) {
  if (!val) return "";
  const d = new Date(val);
  if (!isNaN(d)) return d.toLocaleString();
  return String(val);
}

// Announcements
function getAnnouncements() {
  return fetch(`${API_BASE}/announcements`).then(checkRes);
}

function createAnnouncement(data, token) {
  return fetch(`${API_BASE}/announcements`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(data),
  }).then(checkRes);
}

function editAnnouncement(id, data, token) {
  return fetch(`${API_BASE}/announcements/${id}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(data),
  }).then(checkRes);
}

function deleteAnnouncement(id, token) {
  return fetch(`${API_BASE}/announcements/${id}`, {
    method: "DELETE",
    headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}) },
  }).then(checkRes);
}

// Events
function getEvents() {
  return fetch(`${API_BASE}/events`).then(checkRes);
}

function createEvent(data, token) {
  return fetch(`${API_BASE}/events`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(data),
  }).then(checkRes);
}

function editEvent(id, data, token) {
  return fetch(`${API_BASE}/events/${id}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(data),
  }).then(checkRes);
}

function deleteEvent(id, token) {
  return fetch(`${API_BASE}/events/${id}`, {
    method: "DELETE",
    headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}) },
  }).then(checkRes);
}

// Archives (announcement archives endpoint assumed)
function getAnnouncementArchives() {
  return fetch(`${API_BASE}/announcements/archived`).then(checkRes);
}

//code to display announcement
function displayAnnouncements(list) {
  const container = document.getElementById("announcements-list");
  if (!container) return;
  container.innerHTML = ""; // Clear previous
  list.forEach((a) => {
    const title = pickField(a, ["title", "heading", "name"]);
    const category = pickField(a, ["category", "type"]);
    const body = pickField(a, ["body", "description", "content"]);
    const date = pickField(a, ["date", "createdAt", "timestamp"]);

    const card = document.createElement("div");
    card.className = "announcement card";
    card.innerHTML = `
      <h3>${title}</h3>
      <small>${category} | ${formatDate(date)}</small>
      <p>${body}</p>
      <button class="toggle-payload">Show payload</button>
      <pre class="raw-payload" style="display:none; background:#f7f7f7; padding:8px; overflow:auto;">${JSON.stringify(
        a,
        null,
        2
      )}</pre>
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

// Admin-specific display that writes into admin containers
function displayAdminAnnouncements(list) {
  const container = document.getElementById("admin-announcements-list");
  if (!container) return;
  container.innerHTML = "";
  list.forEach((a) => {
    const title = pickField(a, ["title", "heading", "name"]);
    const category = pickField(a, ["category", "type"]);
    const body = pickField(a, ["body", "description", "content"]);
    const date = pickField(a, ["date", "createdAt", "timestamp"]);

    const card = document.createElement("div");
    card.className = "announcement admin-item card";
    card.innerHTML = `
      <h3>${title}</h3>
      <small>${category} | ${formatDate(date)}</small>
      <p>${body}</p>
      <div class="admin-actions">
        <button data-id="${a._id || a.id}" data-payload='${JSON.stringify(
      a
    ).replace(/'/g, "\\'")}' class="edit-ann">Edit</button>
        <button data-id="${a._id || a.id}" class="del-ann">Delete</button>
      </div>
      <button class="toggle-payload">Show payload</button>
      <pre class="raw-payload" style="display:none; background:#f7f7f7; padding:8px; overflow:auto;">${JSON.stringify(
        a,
        null,
        2
      )}</pre>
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

  // attach handlers for edit/delete
  container.querySelectorAll(".del-ann").forEach((btn) => {
    btn.addEventListener("click", async (e) => {
      const id = btn.dataset.id;
      const token = localStorage.getItem("authToken");
      try {
        await deleteAnnouncement(id, token);
        await loadAnnouncements();
      } catch (err) {
        alert(err.message || JSON.stringify(err));
      }
    });
  });

  container.querySelectorAll(".edit-ann").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      const payload = btn.dataset.payload
        ? JSON.parse(btn.dataset.payload)
        : null;
      if (!payload) return alert("Cannot load item for edit");
      const annForm = document.getElementById("announcement-form");
      document.getElementById("announcement-title").value = pickField(payload, [
        "title",
        "heading",
        "name",
      ]);
      document.getElementById("announcement-body").value = pickField(payload, [
        "body",
        "description",
        "content",
      ]);
      const categoryEl = document.getElementById("announcement-category");
      if (categoryEl)
        categoryEl.value =
          pickField(payload, ["category", "type"]) || categoryEl.value;
      // mark form as editing
      annForm.dataset.editId = payload._id || payload.id;
      const submitBtn = annForm.querySelector('button[type="submit"]');
      if (submitBtn) submitBtn.textContent = "Update Announcement";
      // add cancel button if not present
      if (!annForm.querySelector(".cancel-edit")) {
        const cancelBtn = document.createElement("button");
        cancelBtn.type = "button";
        cancelBtn.className = "cancel-edit";
        cancelBtn.textContent = "Cancel";
        cancelBtn.style.marginLeft = "8px";
        cancelBtn.addEventListener("click", () => {
          delete annForm.dataset.editId;
          annForm.reset();
          if (submitBtn) submitBtn.textContent = "Create Announcement";
          cancelBtn.remove();
        });
        submitBtn.insertAdjacentElement("afterend", cancelBtn);
      }
      // scroll to form
      annForm.scrollIntoView({ behavior: "smooth", block: "center" });
    });
  });
}

// code to get archives (use checkRes for consistent error handling)
function getAnnouncementArchives() {
  return fetch(`${API_BASE}/announcements/archived`).then(checkRes);
}
function getEventArchives() {
  return fetch(`${API_BASE}/events?archived=true`).then(checkRes);
}

// code to update all crud operations to the homepage
async function updateHomePage() {
  const announcements = await getAnnouncements();
  displayAnnouncements(announcements);

  const events = await getEvents();
  displayEvents(events);

  const archives = await getAnnouncementArchives();
  displayArchives(archives);
}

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

    const card = document.createElement("div");
    card.className = "event card";
    const imageUrl = (ev.images && ev.images.length && ev.images[0].url) ? ev.images[0].url : "img/post.jpg";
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

function displayAdminEvents(list) {
  const container = document.getElementById("admin-events-list");
  if (!container) return;
  container.innerHTML = "";
  list.forEach((ev) => {
    const title = pickField(ev, ["title", "eventTitle", "name"]);
    const date = pickField(ev, ["date", "eventDate", "createdAt"]);
    const time = pickField(ev, ["time", "eventTime"]);
    const venue = pickField(ev, ["venue", "location"]);
    const description = pickField(ev, ["description", "body", "details"]);

    const card = document.createElement("div");
    card.className = "event admin-item card";
    const adminImageUrl = (ev.images && ev.images.length && ev.images[0].url) ? ev.images[0].url : "img/post.jpg";
    card.innerHTML = `
      <div class="event-media"><img class="event-img" src="${adminImageUrl}" alt="${title}"/></div>
      <div class="event-content">
        <h3>${title}</h3>
        <small>${formatDate(date)}${time ? " | " + time : ""}${
      venue ? " | " + venue : ""
    }</small>
        <p>${description}</p>
        <div class="admin-actions">
          <button data-id="${ev._id || ev.id}" data-payload='${JSON.stringify(
      ev
    ).replace(/'/g, "\\'")}' class="edit-ev">Edit</button>
          <button data-id="${ev._id || ev.id}" class="del-ev">Delete</button>
        </div>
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

  container.querySelectorAll(".del-ev").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const id = btn.dataset.id;
      const token = localStorage.getItem("authToken");
      try {
        await deleteEvent(id, token);
        await loadEvents();
      } catch (err) {
        alert(err.message || JSON.stringify(err));
      }
    });
  });
  container.querySelectorAll(".edit-ev").forEach((btn) => {
    btn.addEventListener("click", () => {
      const payload = btn.dataset.payload
        ? JSON.parse(btn.dataset.payload)
        : null;
      if (!payload) return alert("Cannot load event for edit");
      const evForm = document.getElementById("event-form");
      document.getElementById("event-title").value = pickField(payload, [
        "title",
        "eventTitle",
        "name",
      ]);
      document.getElementById("event-date").value = pickField(payload, [
        "date",
        "eventDate",
        "createdAt",
      ]);
      document.getElementById("event-time").value = pickField(payload, [
        "time",
        "eventTime",
      ]);
      document.getElementById("event-venue").value = pickField(payload, [
        "venue",
        "location",
      ]);
      document.getElementById("event-description").value = pickField(payload, [
        "description",
        "body",
        "details",
      ]);
      evForm.dataset.editId = payload._id || payload.id;
      const submitBtn = evForm.querySelector('button[type="submit"]');
      if (submitBtn) submitBtn.textContent = "Update Event";
      if (!evForm.querySelector(".cancel-edit")) {
        const cancelBtn = document.createElement("button");
        cancelBtn.type = "button";
        cancelBtn.className = "cancel-edit";
        cancelBtn.textContent = "Cancel";
        cancelBtn.style.marginLeft = "8px";
        cancelBtn.addEventListener("click", () => {
          delete evForm.dataset.editId;
          evForm.reset();
          if (submitBtn) submitBtn.textContent = "Add Event";
          cancelBtn.remove();
        });
        submitBtn.insertAdjacentElement("afterend", cancelBtn);
      }
      evForm.scrollIntoView({ behavior: "smooth", block: "center" });
    });
  });
}

function displayArchives(list) {
  const container = document.getElementById("archive-list");
  if (!container) return;
  container.innerHTML = "";
  list.forEach((item) => {
    const title = pickField(item, ["title", "eventTitle", "name"]);
    const category = pickField(item, ["category", "type", "venue"]);
    const body = pickField(item, ["body", "description", "details"]);
    const date = pickField(item, ["date", "createdAt", "timestamp"]);

    const card = document.createElement("div");
    card.className = "archive-item card";
    card.innerHTML = `
      <h4>${title}</h4>
      <small>${category} | ${formatDate(date)}</small>
      <p>${body}</p>
      <button class="toggle-payload">Show payload</button>
      <pre class="raw-payload" style="display:none; background:#f7f7f7; padding:8px; overflow:auto;">${JSON.stringify(
        item,
        null,
        2
      )}</pre>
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

function displayAdminArchives(list) {
  const container = document.getElementById("admin-archive-list");
  if (!container) return;
  container.innerHTML = "";
  list.forEach((item) => {
    const title = pickField(item, ["title", "eventTitle", "name"]);
    const category = pickField(item, ["category", "type", "venue"]);
    const body = pickField(item, ["body", "description", "details"]);
    const date = pickField(item, ["date", "createdAt", "timestamp"]);

    const card = document.createElement("div");
    card.className = "archive-item admin-item card";
    card.innerHTML = `
      <h4>${title}</h4>
      <small>${category} | ${formatDate(date)}</small>
      <p>${body}</p>
      <button class="toggle-payload">Show payload</button>
      <pre class="raw-payload" style="display:none; background:#f7f7f7; padding:8px; overflow:auto;">${JSON.stringify(
        item,
        null,
        2
      )}</pre>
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

// Loaders used by admin UI
async function loadAnnouncements() {
  try {
    const list = await getAnnouncements();
    // Only update the public homepage announcement container when the flag is enabled
    if (UPDATE_HOMEPAGE_ON_ADMIN_CRUD) displayAnnouncements(list);
    // Always update the admin dashboard announcements list
    displayAdminAnnouncements(list);
  } catch (err) {
    console.error("Failed to load announcements:", err);
  }
}

async function loadEvents() {
  try {
    const list = await getEvents();
    // Only update the public homepage events container when the flag is enabled
    if (UPDATE_HOMEPAGE_ON_ADMIN_CRUD) displayEvents(list);
    // Always update the admin dashboard events list
    displayAdminEvents(list);
  } catch (err) {
    console.error("Failed to load events:", err);
  }
}

async function loadArchive() {
  try {
    const list = await getAnnouncementArchives();
    // Only update the public homepage archive section when the flag is enabled
    if (UPDATE_HOMEPAGE_ON_ADMIN_CRUD) displayArchives(list);
    // Always update the admin dashboard archive list
    displayAdminArchives(list);
  } catch (err) {
    console.error("Failed to load archives:", err);
  }
}

// Hook admin forms
document.addEventListener("DOMContentLoaded", () => {
  const annForm = document.getElementById("announcement-form");
  if (annForm) {
    annForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const token = localStorage.getItem("authToken");
      const data = {
        title: document.getElementById("announcement-title").value,
        body: document.getElementById("announcement-body").value,
        category: document.getElementById("announcement-category").value,
      };
      try {
        if (annForm.dataset.editId) {
          const id = annForm.dataset.editId;
          await editAnnouncement(id, data, token);
          // cleanup edit state
          delete annForm.dataset.editId;
          const submitBtn = annForm.querySelector('button[type="submit"]');
          if (submitBtn) submitBtn.textContent = "Create Announcement";
          const cancelBtn = annForm.querySelector(".cancel-edit");
          if (cancelBtn) cancelBtn.remove();
        } else {
          await createAnnouncement(data, token);
        }
        annForm.reset();
        await loadAnnouncements();
      } catch (err) {
        alert(err.message || JSON.stringify(err));
      }
    });
  }

  const evForm = document.getElementById("event-form");
  if (evForm) {
    evForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const token = localStorage.getItem("authToken");
      const data = {
        title: document.getElementById("event-title").value,
        date: document.getElementById("event-date").value,
        time: document.getElementById("event-time").value,
        venue: document.getElementById("event-venue").value,
        description: document.getElementById("event-description").value,
      };
      try {
        if (evForm.dataset.editId) {
          const id = evForm.dataset.editId;
          await editEvent(id, data, token);
          delete evForm.dataset.editId;
          const submitBtn = evForm.querySelector('button[type="submit"]');
          if (submitBtn) submitBtn.textContent = "Add Event";
          const cancelBtn = evForm.querySelector(".cancel-edit");
          if (cancelBtn) cancelBtn.remove();
        } else {
          await createEvent(data, token);
        }
        evForm.reset();
        await loadEvents();
      } catch (err) {
        alert(err.message || JSON.stringify(err));
      }
    });
  }
});
