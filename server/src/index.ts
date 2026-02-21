import cors from "cors";
import express from "express";
import { clerkMiddleware } from "@clerk/express";
import {
  mcpAuthClerk,
  protectedResourceHandlerClerk,
  authServerMetadataHandlerClerk,
} from "@clerk/mcp-tools/express";
import { widgetsDevServer } from "skybridge/server";
import { mcp } from "./middleware.js";
import server from "./server.js";
import {
  initSnapshots,
  createSnapshot,
  getSnapshot,
  listSnapshots,
  deleteSnapshot,
} from "./snapshots.js";

const app = express();

app.set("trust proxy", true);
app.use(express.json());

const nodeEnv = process.env.NODE_ENV || "development";

if (nodeEnv !== "production") {
  const { devtoolsStaticServer } = await import("@skybridge/devtools");
  app.use(await devtoolsStaticServer());
  app.use(await widgetsDevServer());
}

if (nodeEnv === "production") {
  app.use("/assets", cors());
  app.use("/assets", express.static("dist/assets"));
}

app.use(cors());
app.use(clerkMiddleware());
app.use("/mcp", mcpAuthClerk);
app.use(mcp(server));

// Snapshot routes
initSnapshots();

app.post("/api/snapshots", (req, res) => {
  const { title, html } = req.body;
  if (!title || !html) {
    res.status(400).json({ error: "title and html are required" });
    return;
  }
  const { slug } = createSnapshot(title, html);
  const protocol = req.protocol;
  const host = req.get("host");
  res.json({ slug, url: `${protocol}://${host}/s/${slug}` });
});

app.get("/api/snapshots", (_req, res) => {
  res.json(listSnapshots());
});

app.get("/s/:slug", (req, res) => {
  const html = getSnapshot(req.params.slug);
  if (!html) {
    res.status(404).send("Snapshot not found or expired");
    return;
  }
  res.type("html").send(html);
});

app.delete("/api/snapshots/:slug", (req, res) => {
  const deleted = deleteSnapshot(req.params.slug);
  res.json({ deleted });
});

app.get(
  "/.well-known/oauth-protected-resource/mcp",
  protectedResourceHandlerClerk({ scopes_supported: ["email", "profile"] }),
);

app.get(
  "/.well-known/oauth-authorization-server",
  authServerMetadataHandlerClerk,
);

app.listen(3000, () => {
  console.log("AI Dashboard server running on http://localhost:3000");
});
