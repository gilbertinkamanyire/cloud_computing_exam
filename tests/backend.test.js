const test = require("node:test");
const assert = require("node:assert/strict");
const { createHandler } = require("../backend/index.js");

function createMockCommands() {
  return {
    ScanCommand: class ScanCommand {
      constructor(input) {
        this.input = input;
      }
    },
    PutCommand: class PutCommand {
      constructor(input) {
        this.input = input;
      }
    }
  };
}

function createMockDocClient(initial = {}) {
  const store = {
    announcements: initial.announcements || [],
    inquiries: initial.inquiries || []
  };
  return {
    store,
    async send(cmd) {
      const name = cmd.constructor.name;
      const table = cmd.input.TableName;
      const key = table.includes("inquiries") ? "inquiries" : "announcements";
      if (name === "ScanCommand") {
        return { Items: store[key] };
      }
      if (name === "PutCommand") {
        store[key].push(cmd.input.Item);
        return {};
      }
      throw new Error(`Unexpected command: ${name}`);
    }
  };
}

test("GET /health returns 200 ok", async () => {
  const handler = createHandler({ docClient: createMockDocClient(), commands: createMockCommands() });
  const res = await handler({
    requestContext: { http: { method: "GET" } },
    rawPath: "/health"
  });
  assert.equal(res.statusCode, 200);
  const body = JSON.parse(res.body);
  assert.equal(body.status, "ok");
});

test("GET /announcements seeds default items when table is empty", async () => {
  const docClient = createMockDocClient();
  const handler = createHandler({ docClient, commands: createMockCommands() });
  const res = await handler({
    requestContext: { http: { method: "GET" } },
    rawPath: "/announcements"
  });
  assert.equal(res.statusCode, 200);
  const body = JSON.parse(res.body);
  assert.equal(body.items.length, 4);
  assert.equal(docClient.store.announcements.length, 4);
});

test("POST /announcements validates input and stores item", async () => {
  const docClient = createMockDocClient();
  const handler = createHandler({ docClient, commands: createMockCommands() });

  const bad = await handler({
    requestContext: { http: { method: "POST" } },
    rawPath: "/announcements",
    body: JSON.stringify({ title: "Hi", summary: "Short" })
  });
  assert.equal(bad.statusCode, 400);

  const ok = await handler({
    requestContext: { http: { method: "POST" } },
    rawPath: "/announcements",
    body: JSON.stringify({
      title: "New Cloud Workshop",
      category: "events",
      summary: "Hands-on serverless workshop for all portal members."
    })
  });
  assert.equal(ok.statusCode, 201);
  assert.equal(docClient.store.announcements.length, 1);
});

test("POST /inquiries validates input and stores inquiry", async () => {
  const docClient = createMockDocClient();
  const handler = createHandler({ docClient, commands: createMockCommands() });

  const bad = await handler({
    requestContext: { http: { method: "POST" } },
    rawPath: "/inquiries",
    body: JSON.stringify({ name: "A", email: "bad", message: "short" })
  });
  assert.equal(bad.statusCode, 400);

  const ok = await handler({
    requestContext: { http: { method: "POST" } },
    rawPath: "/inquiries",
    body: JSON.stringify({
      name: "Sarah Namukasa",
      email: "sarah@example.org",
      topic: "general",
      message: "Please share the December workshop registration link."
    })
  });
  assert.equal(ok.statusCode, 201);
  assert.equal(docClient.store.inquiries.length, 1);
});
