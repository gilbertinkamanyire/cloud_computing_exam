const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const {
  ANNOUNCEMENTS,
  RESOURCES,
  filterAnnouncements,
  filterResources,
  validateInquiryForm,
  formatVersionBadge
} = require("../app/portal.js");

const APP_DIR = path.join(__dirname, "..", "app");

test("filterAnnouncements returns all items for 'all' category", () => {
  const result = filterAnnouncements(ANNOUNCEMENTS, "all", "");
  assert.equal(result.length, ANNOUNCEMENTS.length);
});

test("filterAnnouncements filters by category and search keyword", () => {
  const events = filterAnnouncements(ANNOUNCEMENTS, "events", "");
  assert.ok(events.length >= 1);
  assert.ok(events.every((item) => item.category === "events"));

  const searched = filterAnnouncements(ANNOUNCEMENTS, "all", "GitHub Actions");
  assert.equal(searched.length, 1);
  assert.equal(searched[0].id, "ann-3");
});

test("filterAnnouncements returns empty array when no match exists", () => {
  const result = filterAnnouncements(ANNOUNCEMENTS, "policy", "nonexistent-term-xyz");
  assert.equal(result.length, 0);
});

test("filterResources filters by resource type and search query", () => {
  const all = filterResources(RESOURCES, "all");
  assert.equal(all.length, RESOURCES.length);

  const guides = filterResources(RESOURCES, "guide");
  assert.ok(guides.length >= 1);
  assert.ok(guides.every((item) => item.type === "guide"));

  const searched = filterResources(RESOURCES, "all", "Onboarding");
  assert.equal(searched.length, 1);
  assert.equal(searched[0].id, "res-1");
});

test("validateInquiryForm accepts valid input and rejects invalid fields", () => {
  const ok = validateInquiryForm({
    name: "Sarah Namukasa",
    email: "sarah@example.org",
    message: "Please share the onboarding handbook link."
  });
  assert.equal(ok.valid, true);
  assert.equal(ok.error, null);

  const badName = validateInquiryForm({
    name: "A",
    email: "sarah@example.org",
    message: "Valid message body here."
  });
  assert.equal(badName.valid, false);

  const badEmail = validateInquiryForm({
    name: "Sarah Namukasa",
    email: "not-an-email",
    message: "Valid message body here."
  });
  assert.equal(badEmail.valid, false);

  const badMsg = validateInquiryForm({
    name: "Sarah Namukasa",
    email: "sarah@example.org",
    message: "Too short"
  });
  assert.equal(badMsg.valid, false);
});

test("formatVersionBadge normalizes version prefix and build string", () => {
  const formatted = formatVersionBadge({ version: "1.2.3", build: "2026.12.08-002" });
  assert.equal(formatted.versionText, "v1.2.3");
  assert.equal(formatted.buildText, "2026.12.08-002");
});

test("version.json is valid and contains version and build identifiers", () => {
  const raw = fs.readFileSync(path.join(APP_DIR, "version.json"), "utf8");
  const data = JSON.parse(raw);
  assert.ok(typeof data.version === "string" && data.version.length > 0);
  assert.ok(typeof data.build === "string" && data.build.length > 0);
});

test("multi-page HTML files and error.html contain navigation and required sections", () => {
  const pages = [
    { file: "index.html", requiredId: "home" },
    { file: "announcements.html", requiredId: "announcements" },
    { file: "resources.html", requiredId: "resources" },
    { file: "about.html", requiredId: "about" },
    { file: "contact.html", requiredId: "contact" }
  ];

  for (const page of pages) {
    const html = fs.readFileSync(path.join(APP_DIR, page.file), "utf8");
    assert.ok(html.includes(`id="${page.requiredId}"`), `Missing #${page.requiredId} in ${page.file}`);
    assert.ok(html.includes('href="announcements.html"'), `Missing announcements.html link in ${page.file}`);
    assert.ok(html.includes('href="resources.html"'), `Missing resources.html link in ${page.file}`);
    assert.ok(html.includes('href="about.html"'), `Missing about.html link in ${page.file}`);
    assert.ok(html.includes('href="contact.html"'), `Missing contact.html link in ${page.file}`);
    assert.ok(html.includes('id="footer-version"'), `Missing #footer-version in ${page.file}`);
  }

  const indexHtml = fs.readFileSync(path.join(APP_DIR, "index.html"), "utf8");
  assert.ok(indexHtml.includes('id="app-version"'));
  assert.ok(indexHtml.includes('id="app-build"'));

  const errorHtml = fs.readFileSync(path.join(APP_DIR, "error.html"), "utf8");
  assert.ok(errorHtml.includes("404"));
});
