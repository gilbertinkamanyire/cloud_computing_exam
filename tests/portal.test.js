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

test("filterResources filters by resource type", () => {
  const all = filterResources(RESOURCES, "all");
  assert.equal(all.length, RESOURCES.length);

  const guides = filterResources(RESOURCES, "guide");
  assert.ok(guides.length >= 1);
  assert.ok(guides.every((item) => item.type === "guide"));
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

test("index.html and error.html contain required sections and build identifiers", () => {
  const indexHtml = fs.readFileSync(path.join(APP_DIR, "index.html"), "utf8");
  const errorHtml = fs.readFileSync(path.join(APP_DIR, "error.html"), "utf8");

  for (const id of ["home", "announcements", "resources", "about", "contact", "app-version", "app-build"]) {
    assert.ok(indexHtml.includes(`id="${id}"`), `Missing element #${id} in index.html`);
  }
  assert.ok(indexHtml.includes("Horizon Organisation Portal"));
  assert.ok(errorHtml.includes("404"));
});
