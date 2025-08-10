import { Hono } from "hono";
import { agentAccountId, agent } from "@neardefi/shade-agent-js";

const app = new Hono();

app.get("/", async (c) => {
  try {
    console.log("Getting agent account information...");
    
    // Get the agents account Id
    const accountId = await agentAccountId();
    console.log("Agent Account ID:", accountId);

    // Get the balance of the agent account
    const balance = await agent("getBalance");
    console.log("Agent Balance:", balance);

    return c.json({
      accountId: accountId.accountId,
      balance: balance.balance,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error("Error getting agent account:", error);
    return c.json({ 
      error: "Failed to get agent account: " + error, 
      timestamp: new Date().toISOString() 
    }, 500);
  }
});

export default app;