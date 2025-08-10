import { Hono } from "hono";
import { Evm } from "../utils/ethereum";

const app = new Hono();

app.get("/", async (c) => {
  try {
    console.log("Getting ETH account information...");
    
    // Fetch the environment variable inside the route
    const contractId = process.env.NEXT_PUBLIC_contractId;
    if (!contractId) {
      console.error("NEXT_PUBLIC_contractId not found in environment");
      return c.json({ error: "Contract ID not configured" }, 500);
    }

    console.log("Using contract ID:", contractId);
    
    // Derive the price pusher Ethereum address
    const { address: senderAddress } = await Evm.deriveAddressAndPublicKey(
      contractId,
      "ethereum-1",
    );

    console.log("Derived ETH address:", senderAddress);

    // Get the balance of the address
    const balance = await Evm.getBalance(senderAddress);
    console.log("ETH balance:", balance);
    
    return c.json({ 
      senderAddress, 
      balance: Number(balance.balance),
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error("Error getting the derived Ethereum address:", error);
    return c.json({ 
      error: "Failed to get the derived Ethereum address: " + error, 
      timestamp: new Date().toISOString() 
    }, 500);
  }
});

export default app;