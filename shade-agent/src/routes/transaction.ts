import { Hono } from "hono";
import { requestSignature } from "@neardefi/shade-agent-js";
import {
  ethContractAbi,
  ethContractAddress,
  ethRpcUrl,
  Evm,
} from "../utils/ethereum";
import { getEthereumPriceUSD } from "../utils/fetch-eth-price";
import { Contract, JsonRpcProvider } from "ethers";
import { utils } from "chainsig.js";
const { toRSV, uint8ArrayToHex } = utils.cryptography;

const app = new Hono();

app.get("/", async (c) => {
  try {
    console.log("Starting transaction execution...");
    
    // Fetch the environment variable inside the route
    const contractId = process.env.NEXT_PUBLIC_contractId;
    if (!contractId) {
      console.error("NEXT_PUBLIC_contractId not found in environment");
      return c.json({ error: "Contract ID not configured" }, 500);
    }

    console.log("Using contract ID:", contractId);

    // Get the ETH price
    console.log("Fetching ETH price...");
    const ethPrice = await getEthereumPriceUSD();
    if (!ethPrice) {
      console.error("Failed to fetch ETH price");
      return c.json({ error: "Failed to fetch ETH price" }, 500);
    }
    console.log("ETH Price:", ethPrice);

    // Get the transaction and payload to sign
    console.log("Preparing transaction payload...");
    const { transaction, hashesToSign } = await getPricePayload(
      ethPrice,
      contractId,
    );

    console.log("Requesting signature from shade agent...");
    // Call the agent contract to get a signature for the payload
    const signRes = await requestSignature({
      path: "ethereum-1",
      payload: uint8ArrayToHex(hashesToSign[0]),
    });
    console.log("Signature received:", signRes);

    // Reconstruct the signed transaction
    console.log("Finalizing transaction...");
    const signedTransaction = Evm.finalizeTransactionSigning({
      transaction,
      rsvSignatures: [toRSV(signRes)],
    });

    // Broadcast the signed transaction
    console.log("Broadcasting transaction...");
    const txHash = await Evm.broadcastTx(signedTransaction);
    console.log("Transaction broadcasted:", txHash);

    // Send back both the txHash and the new price optimistically
    return c.json({
      success: true,
      txHash: txHash.hash,
      newPrice: (ethPrice / 100).toFixed(2),
      ethPrice: ethPrice,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error("Failed to send the transaction:", error);
    return c.json({ 
      success: false,
      error: "Failed to send the transaction: " + error,
      timestamp: new Date().toISOString()
    }, 500);
  }
});

// Handle POST requests for more complex transaction data
app.post("/", async (c) => {
  try {
    const body = await c.req.json();
    console.log("Received POST transaction request:", body);
    
    // For now, fallback to the same logic as GET
    // In the future, this could handle different transaction types
    // based on the request body (investment steps, etc.)
    
    // Redirect to GET logic for now
    return app.fetch(new Request(c.req.url, { method: 'GET' }));
  } catch (error) {
    console.error("Failed to process POST transaction:", error);
    return c.json({ 
      success: false,
      error: "Failed to process transaction: " + error,
      timestamp: new Date().toISOString()
    }, 500);
  }
});

async function getPricePayload(ethPrice: number, contractId: string) {
  console.log("Creating price payload for ETH price:", ethPrice);
  
  // Derive the price pusher Ethereum address
  const { address: senderAddress } = await Evm.deriveAddressAndPublicKey(
    contractId,
    "ethereum-1",
  );
  console.log("Using sender address:", senderAddress);
  
  // Create a new JSON-RPC provider for the Ethereum network
  const provider = new JsonRpcProvider(ethRpcUrl);
  
  // Create a new contract interface for the Ethereum Oracle contract
  const contract = new Contract(ethContractAddress, ethContractAbi, provider);
  
  // Encode the function data for the updatePrice function
  const data = contract.interface.encodeFunctionData("updatePrice", [ethPrice]);
  console.log("Encoded function data:", data);
  
  // Prepare the transaction for signing 
  const { transaction, hashesToSign } = await Evm.prepareTransactionForSigning({
    from: senderAddress,
    to: ethContractAddress,
    data,
  });

  console.log("Transaction prepared for signing");
  return { transaction, hashesToSign };
}

export default app;