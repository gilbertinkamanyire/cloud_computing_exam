const ANNOUNCEMENTS = [
  {
    id: "ann-1",
    title: "Q4 Community Digital Skills Workshop Schedule",
    category: "events",
    date: "2026-12-05",
    summary: "Registration is now open for December hands-on sessions covering cloud fundamentals, cybersecurity hygiene, and collaborative office tools."
  },
  {
    id: "ann-2",
    title: "Updated Data Privacy & Acceptable Use Policy",
    category: "policy",
    date: "2026-12-01",
    summary: "All portal contributors and resource coordinators are advised to review the revised 2026 data handling guidelines."
  },
  {
    id: "ann-3",
    title: "Automated Portal Deployment Pipeline Live",
    category: "general",
    date: "2026-12-08",
    summary: "Horizon Portal updates are now verified through automated CI checks and deployed directly to AWS S3 via GitHub Actions."
  },
  {
    id: "ann-4",
    title: "Annual Stakeholder Town Hall & Feedback Forum",
    category: "events",
    date: "2026-12-14",
    summary: "Join leadership online on 14 December 2026 at 14:00 EAT to review 2026 milestones and 2027 community priorities."
  }
];

const RESOURCES = [
  {
    id: "res-1",
    title: "Member Onboarding Handbook (2026)",
    type: "guide",
    format: "PDF • 1.2 MB",
    summary: "Step-by-step orientation guide for new members, volunteers, and regional chapter coordinators."
  },
  {
    id: "res-2",
    title: "Community Grant & Event Request Form",
    type: "form",
    format: "DOCX • 340 KB",
    summary: "Standard application template for proposing local workshops, outreach events, or equipment support."
  },
  {
    id: "res-3",
    title: "2026 Semi-Annual Impact & Operations Report",
    type: "report",
    format: "PDF • 2.4 MB",
    summary: "Summary of community reach, training completions, and infrastructure reliability metrics."
  },
  {
    id: "res-4",
    title: "Cloud Portal Contributor Quickstart",
    type: "guide",
    format: "MD • 45 KB",
    summary: "Instructions for submitting announcement updates through pull requests and automated validation."
  }
];

function filterAnnouncements(items, category = "all", query = "") {
  const normalizedCategory = String(category || "all").toLowerCase().trim();
  const normalizedQuery = String(query || "").toLowerCase().trim();

  return items.filter((item) => {
    const matchesCategory =
      normalizedCategory === "all" || item.category.toLowerCase() === normalizedCategory;
    const matchesQuery =
      !normalizedQuery ||
      item.title.toLowerCase().includes(normalizedQuery) ||
      item.summary.toLowerCase().includes(normalizedQuery);
    return matchesCategory && matchesQuery;
  });
}

function filterResources(items, type = "all", query = "") {
  const normalizedType = String(type || "all").toLowerCase().trim();
  const normalizedQuery = String(query || "").toLowerCase().trim();

  return items.filter((item) => {
    const matchesType = normalizedType === "all" || item.type.toLowerCase() === normalizedType;
    const matchesQuery =
      !normalizedQuery ||
      item.title.toLowerCase().includes(normalizedQuery) ||
      item.summary.toLowerCase().includes(normalizedQuery);
    return matchesType && matchesQuery;
  });
}

function validateInquiryForm({ name, email, message }) {
  const trimmedName = String(name || "").trim();
  const trimmedEmail = String(email || "").trim();
  const trimmedMessage = String(message || "").trim();

  if (trimmedName.length < 2) {
    return { valid: false, error: "Please enter your full name (at least 2 characters)." };
  }
  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailPattern.test(trimmedEmail)) {
    return { valid: false, error: "Please enter a valid email address." };
  }
  if (trimmedMessage.length < 10) {
    return { valid: false, error: "Please enter a message of at least 10 characters." };
  }
  return { valid: true, error: null };
}

function formatVersionBadge(versionInfo) {
  const version = versionInfo?.version || "1.0.0";
  const build = versionInfo?.build || "dev";
  return {
    versionText: `v${version.replace(/^v/, "")}`,
    buildText: build
  };
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function loadStoredList(key) {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveStoredList(key, items) {
  try {
    window.localStorage.setItem(key, JSON.stringify(items));
  } catch {
    // Ignore storage quota errors
  }
}

function getApiBaseUrl() {
  if (typeof window !== "undefined" && window.PORTAL_CONFIG && window.PORTAL_CONFIG.apiBaseUrl) {
    return String(window.PORTAL_CONFIG.apiBaseUrl).replace(/\/$/, "");
  }
  return "";
}

async function apiRequest(path, options = {}) {
  const baseUrl = getApiBaseUrl();
  if (!baseUrl || typeof fetch !== "function") return null;
  const res = await fetch(`${baseUrl}${path}`, {
    headers: { "Content-Type": "application/json", ...(options.headers || {}) },
    ...options
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

function initPortal() {
  if (typeof document === "undefined") return;

  const navToggle = document.getElementById("nav-toggle");
  const primaryNav = document.getElementById("primary-nav");
  if (navToggle && primaryNav) {
    navToggle.addEventListener("click", () => {
      const isOpen = primaryNav.classList.toggle("is-open");
      navToggle.setAttribute("aria-expanded", String(isOpen));
    });
  }

  let allAnnouncements = [...loadStoredList("horizon_draft_announcements"), ...ANNOUNCEMENTS];

  function renderFeaturedAndMetrics() {
    const featuredAnnouncements = document.getElementById("featured-announcements");
    if (featuredAnnouncements) {
      featuredAnnouncements.innerHTML = allAnnouncements
        .slice(0, 3)
        .map(
          (item) => `
          <article class="card">
            <div class="card-top">
              <span class="badge">${escapeHtml(item.category)}</span>
              <time datetime="${escapeHtml(item.date)}">${escapeHtml(item.date)}</time>
            </div>
            <h3>${escapeHtml(item.title)}</h3>
            <p>${escapeHtml(item.summary)}</p>
          </article>`
        )
        .join("");
    }

    const metricAnn = document.getElementById("metric-announcements");
    const metricRes = document.getElementById("metric-resources");
    if (metricAnn) metricAnn.textContent = String(allAnnouncements.length);
    if (metricRes) metricRes.textContent = String(RESOURCES.length);
  }

  renderFeaturedAndMetrics();

  // Announcements page
  const announcementsList = document.getElementById("announcements-list");
  const announcementsEmpty = document.getElementById("announcements-empty");
  const announcementSearch = document.getElementById("announcement-search");
  let activeAnnouncementCategory = "all";

  function renderAnnouncements() {
    if (!announcementsList) return;
    const filtered = filterAnnouncements(
      allAnnouncements,
      activeAnnouncementCategory,
      announcementSearch ? announcementSearch.value : ""
    );

    if (filtered.length === 0) {
      announcementsList.innerHTML = "";
      if (announcementsEmpty) announcementsEmpty.hidden = false;
      return;
    }

    if (announcementsEmpty) announcementsEmpty.hidden = true;
    announcementsList.innerHTML = filtered
      .map(
        (item) => `
        <article class="card">
          <div class="card-top">
            <span class="badge">${escapeHtml(item.category)}</span>
            <time datetime="${escapeHtml(item.date)}">${escapeHtml(item.date)}</time>
          </div>
          <h3>${escapeHtml(item.title)}</h3>
          <p>${escapeHtml(item.summary)}</p>
        </article>`
      )
      .join("");
  }

  document.querySelectorAll("[data-announcement-filter]").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll("[data-announcement-filter]").forEach((b) => b.classList.remove("is-active"));
      btn.classList.add("is-active");
      activeAnnouncementCategory = btn.getAttribute("data-announcement-filter") || "all";
      renderAnnouncements();
    });
  });

  if (announcementSearch) {
    announcementSearch.addEventListener("input", renderAnnouncements);
  }

  const announcementForm = document.getElementById("announcement-form");
  const annFeedback = document.getElementById("ann-feedback");
  if (announcementForm && annFeedback) {
    announcementForm.addEventListener("submit", async (event) => {
      event.preventDefault();
      const title = document.getElementById("ann-title").value.trim();
      const category = document.getElementById("ann-category").value;
      const summary = document.getElementById("ann-summary").value.trim();

      annFeedback.classList.remove("is-success", "is-error");
      if (title.length < 4 || summary.length < 10) {
        annFeedback.textContent = "Please provide a title (4+ chars) and summary (10+ chars).";
        annFeedback.classList.add("is-error");
        return;
      }

      try {
        const created = await apiRequest("/announcements", {
          method: "POST",
          body: JSON.stringify({ title, category, summary })
        });
        const newNotice = created?.item || {
          id: `draft-${Date.now()}`,
          title,
          category,
          date: new Date().toISOString().slice(0, 10),
          summary
        };
        allAnnouncements.unshift(newNotice);
        annFeedback.textContent = created?.item
          ? "Announcement published to DynamoDB via API Gateway."
          : "Draft announcement added locally.";
        annFeedback.classList.add("is-success");
        announcementForm.reset();
        renderAnnouncements();
        renderFeaturedAndMetrics();
      } catch (err) {
        annFeedback.textContent = err.message || "Unable to publish announcement.";
        annFeedback.classList.add("is-error");
      }
    });
  }

  // Resources page
  const resourcesList = document.getElementById("resources-list");
  const resourcesEmpty = document.getElementById("resources-empty");
  const resourceSearch = document.getElementById("resource-search");
  const modal = document.getElementById("resource-modal");
  const modalDownloadBtn = document.getElementById("modal-download-btn");
  let activeResourceType = "all";
  let selectedResource = null;

  function renderResources() {
    if (!resourcesList) return;
    const filtered = filterResources(
      RESOURCES,
      activeResourceType,
      resourceSearch ? resourceSearch.value : ""
    );

    if (filtered.length === 0) {
      resourcesList.innerHTML = "";
      if (resourcesEmpty) resourcesEmpty.hidden = false;
      return;
    }

    if (resourcesEmpty) resourcesEmpty.hidden = true;
    resourcesList.innerHTML = filtered
      .map(
        (item) => `
        <article class="card">
          <div class="card-top">
            <span class="badge">${escapeHtml(item.type)}</span>
            <span>${escapeHtml(item.format)}</span>
          </div>
          <h3>${escapeHtml(item.title)}</h3>
          <p>${escapeHtml(item.summary)}</p>
          <div class="card-footer">
            <button type="button" class="btn btn-secondary" data-resource-id="${escapeHtml(item.id)}">
              View Details
            </button>
          </div>
        </article>`
      )
      .join("");
  }

  document.querySelectorAll("[data-resource-filter]").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll("[data-resource-filter]").forEach((b) => b.classList.remove("is-active"));
      btn.classList.add("is-active");
      activeResourceType = btn.getAttribute("data-resource-filter") || "all";
      renderResources();
    });
  });

  if (resourceSearch) {
    resourceSearch.addEventListener("input", renderResources);
  }

  if (resourcesList && modal) {
    resourcesList.addEventListener("click", (event) => {
      const target = event.target.closest("[data-resource-id]");
      if (!target) return;
      const resource = RESOURCES.find((r) => r.id === target.getAttribute("data-resource-id"));
      if (!resource) return;
      selectedResource = resource;
      document.getElementById("modal-type").textContent = resource.type;
      document.getElementById("modal-title").textContent = resource.title;
      document.getElementById("modal-summary").textContent = resource.summary;
      document.getElementById("modal-meta").textContent = `Format: ${resource.format}`;
      modal.hidden = false;
    });

    modal.querySelectorAll("[data-close-modal]").forEach((el) => {
      el.addEventListener("click", () => {
        modal.hidden = true;
      });
    });

    if (modalDownloadBtn) {
      modalDownloadBtn.addEventListener("click", () => {
        if (!selectedResource) return;
        const content = `${selectedResource.title}\nType: ${selectedResource.type}\nFormat: ${selectedResource.format}\n\n${selectedResource.summary}\n`;
        const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = `${selectedResource.id}-summary.txt`;
        document.body.appendChild(link);
        link.click();
        link.remove();
        URL.revokeObjectURL(url);
      });
    }
  }

  // Contact page
  const inquiryForm = document.getElementById("inquiry-form");
  const formFeedback = document.getElementById("form-feedback");
  const recentWrap = document.getElementById("recent-inquiries-wrap");
  const recentList = document.getElementById("recent-inquiries-list");

  function renderRecentInquiries(remoteItems) {
    if (!recentWrap || !recentList) return;
    const items = Array.isArray(remoteItems) ? remoteItems : loadStoredList("horizon_inquiries");
    if (items.length === 0) {
      recentWrap.hidden = true;
      return;
    }
    recentWrap.hidden = false;
    recentList.innerHTML = items
      .slice(0, 5)
      .map(
        (entry) =>
          `<li><strong>${escapeHtml(entry.topic)}</strong> — ${escapeHtml(entry.name)} (${escapeHtml(entry.date)})</li>`
      )
      .join("");
  }

  if (inquiryForm && formFeedback) {
    inquiryForm.addEventListener("submit", async (event) => {
      event.preventDefault();
      const name = document.getElementById("sender-name").value;
      const email = document.getElementById("sender-email").value;
      const topic = document.getElementById("sender-topic").value;
      const message = document.getElementById("sender-message").value;

      const result = validateInquiryForm({ name, email, message });

      formFeedback.classList.remove("is-success", "is-error");
      if (!result.valid) {
        formFeedback.textContent = result.error;
        formFeedback.classList.add("is-error");
        return;
      }

      try {
        const created = await apiRequest("/inquiries", {
          method: "POST",
          body: JSON.stringify({ name, email, topic, message })
        });
        if (created?.item) {
          const latest = await apiRequest("/inquiries");
          renderRecentInquiries(latest?.items);
          formFeedback.textContent = "Thank you! Your inquiry has been saved to DynamoDB.";
        } else {
          const stored = loadStoredList("horizon_inquiries");
          stored.unshift({
            name: name.trim(),
            topic,
            date: new Date().toISOString().slice(0, 10)
          });
          saveStoredList("horizon_inquiries", stored);
          renderRecentInquiries();
          formFeedback.textContent = "Thank you! Your inquiry has been recorded locally.";
        }
        formFeedback.classList.add("is-success");
        inquiryForm.reset();
      } catch (err) {
        formFeedback.textContent = err.message || "Failed to submit inquiry.";
        formFeedback.classList.add("is-error");
      }
    });
  }

  // Hydrate announcements and inquiries from live API Gateway backend
  apiRequest("/announcements")
    .then((data) => {
      if (data && Array.isArray(data.items) && data.items.length > 0) {
        allAnnouncements = data.items;
        renderAnnouncements();
        renderFeaturedAndMetrics();
      }
    })
    .catch(() => {});

  if (recentWrap) {
    apiRequest("/inquiries")
      .then((data) => {
        if (data && Array.isArray(data.items)) {
          renderRecentInquiries(data.items);
        }
      })
      .catch(() => {});
  }

  // Load version.json dynamically if served over HTTP(S)
  if (typeof fetch === "function") {
    fetch("version.json", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!data) return;
        const formatted = formatVersionBadge(data);
        const appVersion = document.getElementById("app-version");
        const appBuild = document.getElementById("app-build");
        const footerVersion = document.getElementById("footer-version");
        const footerBuild = document.getElementById("footer-build");
        if (appVersion) appVersion.textContent = formatted.versionText;
        if (appBuild) appBuild.textContent = formatted.buildText;
        if (footerVersion) footerVersion.textContent = formatted.versionText;
        if (footerBuild) footerBuild.textContent = formatted.buildText;
      })
      .catch(() => {
        // Fallback to static HTML version when opened via file://
      });
  }

  renderAnnouncements();
  renderResources();
  renderRecentInquiries();
}

if (typeof document !== "undefined") {
  document.addEventListener("DOMContentLoaded", initPortal);
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = {
    ANNOUNCEMENTS,
    RESOURCES,
    filterAnnouncements,
    filterResources,
    validateInquiryForm,
    formatVersionBadge
  };
}
