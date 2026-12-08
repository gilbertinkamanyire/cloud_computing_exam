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

/**
 * Filter announcements by category and optional search query.
 */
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

/**
 * Filter resources by type.
 */
function filterResources(items, type = "all") {
  const normalizedType = String(type || "all").toLowerCase().trim();
  if (normalizedType === "all") return items.slice();
  return items.filter((item) => item.type.toLowerCase() === normalizedType);
}

/**
 * Validate inquiry form payload.
 */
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

/**
 * Format version metadata for display.
 */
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

function initPortal() {
  if (typeof document === "undefined") return;

  const announcementsList = document.getElementById("announcements-list");
  const announcementsEmpty = document.getElementById("announcements-empty");
  const resourcesList = document.getElementById("resources-list");
  const searchInput = document.getElementById("announcement-search");
  const navToggle = document.getElementById("nav-toggle");
  const primaryNav = document.getElementById("primary-nav");
  const inquiryForm = document.getElementById("inquiry-form");
  const formFeedback = document.getElementById("form-feedback");
  const modal = document.getElementById("resource-modal");

  let activeAnnouncementCategory = "all";
  let activeResourceType = "all";

  function renderAnnouncements() {
    if (!announcementsList) return;
    const filtered = filterAnnouncements(
      ANNOUNCEMENTS,
      activeAnnouncementCategory,
      searchInput ? searchInput.value : ""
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

  function renderResources() {
    if (!resourcesList) return;
    const filtered = filterResources(RESOURCES, activeResourceType);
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

  document.querySelectorAll("[data-announcement-filter]").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll("[data-announcement-filter]").forEach((b) => b.classList.remove("is-active"));
      btn.classList.add("is-active");
      activeAnnouncementCategory = btn.getAttribute("data-announcement-filter") || "all";
      renderAnnouncements();
    });
  });

  document.querySelectorAll("[data-resource-filter]").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll("[data-resource-filter]").forEach((b) => b.classList.remove("is-active"));
      btn.classList.add("is-active");
      activeResourceType = btn.getAttribute("data-resource-filter") || "all";
      renderResources();
    });
  });

  if (searchInput) {
    searchInput.addEventListener("input", renderAnnouncements);
  }

  if (navToggle && primaryNav) {
    navToggle.addEventListener("click", () => {
      const isOpen = primaryNav.classList.toggle("is-open");
      navToggle.setAttribute("aria-expanded", String(isOpen));
    });
  }

  if (resourcesList && modal) {
    resourcesList.addEventListener("click", (event) => {
      const target = event.target.closest("[data-resource-id]");
      if (!target) return;
      const resource = RESOURCES.find((r) => r.id === target.getAttribute("data-resource-id"));
      if (!resource) return;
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
  }

  if (inquiryForm && formFeedback) {
    inquiryForm.addEventListener("submit", (event) => {
      event.preventDefault();
      const result = validateInquiryForm({
        name: document.getElementById("sender-name").value,
        email: document.getElementById("sender-email").value,
        message: document.getElementById("sender-message").value
      });

      formFeedback.classList.remove("is-success", "is-error");
      if (!result.valid) {
        formFeedback.textContent = result.error;
        formFeedback.classList.add("is-error");
        return;
      }

      formFeedback.textContent = "Thank you! Your inquiry has been recorded for our communications team.";
      formFeedback.classList.add("is-success");
      inquiryForm.reset();
    });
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
