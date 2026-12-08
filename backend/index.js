const crypto = require("node:crypto");

const DEFAULT_ANNOUNCEMENTS = [
  {
    id: "ann-1",
    title: "Q4 Community Digital Skills Workshop Schedule",
    category: "events",
    date: "2026-12-05",
    summary:
      "Registration is now open for December hands-on sessions covering cloud fundamentals, cybersecurity hygiene, and collaborative office tools."
  },
  {
    id: "ann-2",
    title: "Updated Data Privacy & Acceptable Use Policy",
    category: "policy",
    date: "2026-12-01",
    summary:
      "All portal contributors and resource coordinators are advised to review the revised 2026 data handling guidelines."
  },
  {
    id: "ann-3",
    title: "Automated Portal Deployment Pipeline Live",
    category: "general",
    date: "2026-12-08",
    summary:
      "Horizon Portal updates are now verified through automated CI checks and deployed directly to AWS S3 via GitHub Actions."
  },
  {
    id: "ann-4",
    title: "Annual Stakeholder Town Hall & Feedback Forum",
    category: "events",
    date: "2026-12-14",
    summary:
      "Join leadership online on 14 December 2026 at 14:00 EAT to review 2026 milestones and 2027 community priorities."
  }
];

function jsonResponse(statusCode, body) {
  return {
    statusCode,
    headers: {
      "Content-Type": "application/json",
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type"
    },
    body: JSON.stringify(body)
  };
}

function getDynamoClient(deps) {
  if (deps.docClient) {
    return deps.docClient;
  }
  const { DynamoDBClient } = require("@aws-sdk/client-dynamodb");
  const { DynamoDBDocumentClient } = require("@aws-sdk/lib-dynamodb");
  return DynamoDBDocumentClient.from(
    new DynamoDBClient({ region: process.env.AWS_REGION || "eu-north-1" })
  );
}

function createHandler(deps = {}) {
  const announcementsTable =
    deps.announcementsTable || process.env.ANNOUNCEMENTS_TABLE || "horizon-portal-announcements";
  const inquiriesTable =
    deps.inquiriesTable || process.env.INQUIRIES_TABLE || "horizon-portal-inquiries";

  return async function handler(event) {
    const docClient = getDynamoClient(deps);
    const { ScanCommand, PutCommand } = deps.commands || require("@aws-sdk/lib-dynamodb");
    const method = (event.requestContext?.http?.method || event.httpMethod || "GET").toUpperCase();
    const rawPath = event.rawPath || event.path || "/";

    if (method === "OPTIONS") {
      return jsonResponse(204, {});
    }

    try {
      if (method === "GET" && rawPath === "/health") {
        return jsonResponse(200, {
          status: "ok",
          service: "horizon-portal-api",
          timestamp: new Date().toISOString()
        });
      }

      if (method === "GET" && rawPath === "/announcements") {
        const result = await docClient.send(
          new ScanCommand({ TableName: announcementsTable })
        );
        let items = result.Items || [];
        if (items.length === 0) {
          for (const seed of DEFAULT_ANNOUNCEMENTS) {
            await docClient.send(
              new PutCommand({ TableName: announcementsTable, Item: seed })
            );
          }
          items = [...DEFAULT_ANNOUNCEMENTS];
        }
        items.sort((a, b) => String(b.date).localeCompare(String(a.date)));
        return jsonResponse(200, { items });
      }

      if (method === "POST" && rawPath === "/announcements") {
        const payload = JSON.parse(event.body || "{}");
        const title = String(payload.title || "").trim();
        const category = String(payload.category || "general").trim().toLowerCase();
        const summary = String(payload.summary || "").trim();

        if (title.length < 4 || summary.length < 10) {
          return jsonResponse(400, {
            error: "Title (4+ chars) and summary (10+ chars) are required."
          });
        }
        if (!["general", "events", "policy"].includes(category)) {
          return jsonResponse(400, { error: "Invalid announcement category." });
        }

        const item = {
          id: `ann-${crypto.randomUUID().slice(0, 8)}`,
          title,
          category,
          summary,
          date: new Date().toISOString().slice(0, 10),
          createdAt: new Date().toISOString()
        };

        await docClient.send(
          new PutCommand({ TableName: announcementsTable, Item: item })
        );
        return jsonResponse(201, { item });
      }

      if (method === "GET" && rawPath === "/inquiries") {
        const result = await docClient.send(
          new ScanCommand({ TableName: inquiriesTable })
        );
        const items = (result.Items || []).sort((a, b) =>
          String(b.createdAt || "").localeCompare(String(a.createdAt || ""))
        );
        return jsonResponse(200, { items: items.slice(0, 10) });
      }

      if (method === "POST" && rawPath === "/inquiries") {
        const payload = JSON.parse(event.body || "{}");
        const name = String(payload.name || "").trim();
        const email = String(payload.email || "").trim();
        const topic = String(payload.topic || "general").trim();
        const message = String(payload.message || "").trim();

        if (name.length < 2) {
          return jsonResponse(400, { error: "Full name must be at least 2 characters." });
        }
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
          return jsonResponse(400, { error: "Valid email address is required." });
        }
        if (message.length < 10) {
          return jsonResponse(400, { error: "Message must be at least 10 characters." });
        }

        const item = {
          id: `inq-${crypto.randomUUID().slice(0, 8)}`,
          name,
          email,
          topic,
          message,
          date: new Date().toISOString().slice(0, 10),
          createdAt: new Date().toISOString()
        };

        await docClient.send(
          new PutCommand({ TableName: inquiriesTable, Item: item })
        );
        return jsonResponse(201, { item, message: "Inquiry saved to database." });
      }

      return jsonResponse(404, { error: "Route not found" });
    } catch (err) {
      return jsonResponse(500, { error: err.message || "Internal server error" });
    }
  };
}

exports.createHandler = createHandler;
exports.handler = createHandler();
