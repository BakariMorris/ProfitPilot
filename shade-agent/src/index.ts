import { Hono } from "hono";
import { serve } from "@hono/node-server";
import { cors } from "hono/cors";
import dotenv from "dotenv";

// Load environment variables from .env file (only needed for local development)
if (process.env.NODE_ENV !== "production") {
  dotenv.config({ path: ".env.local" });
  dotenv.config({ path: ".env" });
}

// Import routes
import ethAccount from "./routes/ethAccount";
import agentAccount from "./routes/agentAccount";
import transaction from "./routes/transaction";
import swap from "./routes/swap";
import portfolio from "./routes/portfolio";

const app = new Hono();

// Configure CORS to allow requests from the frontend
app.use(cors({
  origin: ["http://localhost:3000", "http://localhost:3001", "http://localhost:3002"],
  credentials: true,
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
}));

// Health check
app.get("/", (c) => c.json({ message: "Shade Agent is running", timestamp: new Date().toISOString() }));

// Routes
app.route("/api/eth-account", ethAccount);
app.route("/api/agent-account", agentAccount);
app.route("/api/transaction", transaction);
app.route("/api/swap", swap);
app.route("/api/portfolio", portfolio);

// Start the server
const port = Number(process.env.SHADE_AGENT_PORT || "3001");

console.log(`🤖 Shade Agent is running on port ${port}`);

serve({ fetch: app.fetch, port });