import { Hono } from "hono";
import { requestSignature } from "@neardefi/shade-agent-js";
import {
  ethContractAbi,
  ethContractAddress,
  ethRpcUrl,
  Evm,
} from "../utils/ethereum";
import { getCryptoPriceUSD, SupportedCrypto } from "../utils/fetch-crypto-prices";
import { Contract, JsonRpcProvider } from "ethers";
import { utils } from "chainsig.js";
const { toRSV, uint8ArrayToHex } = utils.cryptography;

const app = new Hono();

app.get("/", async (c) => {
  try {
    console.log("Starting transaction execution...");
    
    // Default to ETH for backward compatibility
    const crypto = (c.req.query('crypto') as SupportedCrypto) || 'ETH';
    console.log(`Processing ${crypto} transaction...`);
    
    // Fetch the environment variable inside the route
    const contractId = process.env.NEXT_PUBLIC_contractId;
    if (!contractId) {
      console.error("NEXT_PUBLIC_contractId not found in environment");
      return c.json({ error: "Contract ID not configured" }, 500);
    }

    console.log("Using contract ID:", contractId);

    // Get the crypto price
    console.log(`Fetching ${crypto} price...`);
    const cryptoPrice = await getCryptoPriceUSD(crypto);
    if (!cryptoPrice) {
      console.error(`Failed to fetch ${crypto} price`);
      return c.json({ error: `Failed to fetch ${crypto} price` }, 500);
    }
    console.log(`${crypto} Price:`, cryptoPrice);

    // Get the transaction and payload to sign
    console.log("Preparing transaction payload...");
    const { transaction, hashesToSign } = await getCryptoPurchasePayload(
      crypto,
      cryptoPrice,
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
      crypto: crypto,
      txHash: txHash.hash,
      newPrice: (cryptoPrice / 100).toFixed(2),
      price: cryptoPrice,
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
    
    const { crypto = 'ETH', amount } = body;
    
    if (!['ETH', 'SOL', 'ADA'].includes(crypto)) {
      return c.json({ 
        success: false,
        error: `Unsupported cryptocurrency: ${crypto}. Supported: ETH, SOL, ADA`,
        timestamp: new Date().toISOString()
      }, 400);
    }
    
    console.log(`Processing ${crypto} purchase contract creation...`);
    
    // Fetch the environment variable inside the route
    const contractId = process.env.NEXT_PUBLIC_contractId;
    if (!contractId) {
      console.error("NEXT_PUBLIC_contractId not found in environment");
      return c.json({ error: "Contract ID not configured" }, 500);
    }

    // Get the crypto price
    console.log(`Fetching ${crypto} price...`);
    const cryptoPrice = await getCryptoPriceUSD(crypto as SupportedCrypto);
    if (!cryptoPrice) {
      console.error(`Failed to fetch ${crypto} price`);
      return c.json({ error: `Failed to fetch ${crypto} price` }, 500);
    }
    console.log(`${crypto} Price:`, cryptoPrice);

    // Get the transaction and payload to sign
    console.log("Preparing transaction payload...");
    const { transaction, hashesToSign } = await getCryptoPurchasePayload(
      crypto as SupportedCrypto,
      cryptoPrice,
      contractId,
      amount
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

    return c.json({
      success: true,
      crypto: crypto,
      txHash: txHash.hash,
      price: (cryptoPrice / 100).toFixed(2),
      amount: amount || 'market',
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error("Failed to process POST transaction:", error);
    return c.json({ 
      success: false,
      error: "Failed to process transaction: " + error,
      timestamp: new Date().toISOString()
    }, 500);
  }
});

async function getCryptoPurchasePayload(
  crypto: SupportedCrypto, 
  cryptoPrice: number, 
  contractId: string, 
  amount?: number
) {
  console.log(`Creating purchase payload for ${crypto} price:`, cryptoPrice, amount ? `amount: ${amount}` : '');
  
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
  
  // Encode the function data based on crypto type
  let data: string;
  switch (crypto) {
    case 'ETH':
      data = contract.interface.encodeFunctionData("updatePrice", [cryptoPrice]);
      break;
    case 'SOL':
      // For SOL purchases, create a purchase order with SOL price
      data = contract.interface.encodeFunctionData("createPurchaseOrder", [
        "SOL", // asset symbol
        cryptoPrice, // price
        amount || 1000000, // default amount in smallest unit
        senderAddress // buyer address
      ]);
      break;
    case 'ADA':
      // For ADA purchases, create a purchase order with ADA price
      data = contract.interface.encodeFunctionData("createPurchaseOrder", [
        "ADA", // asset symbol  
        cryptoPrice, // price
        amount || 1000000, // default amount in smallest unit
        senderAddress // buyer address
      ]);
      break;
    default:
      throw new Error(`Unsupported cryptocurrency: ${crypto}`);
  }
  
  console.log(`Encoded ${crypto} function data:`, data);
  
  // Prepare the transaction for signing 
  const { transaction, hashesToSign } = await Evm.prepareTransactionForSigning({
    from: senderAddress,
    to: ethContractAddress,
    data,
  });

  console.log(`${crypto} transaction prepared for signing`);
  return { transaction, hashesToSign };
}

// Keep the legacy function for backward compatibility
async function getPricePayload(ethPrice: number, contractId: string) {
  return getCryptoPurchasePayload('ETH', ethPrice, contractId);
}

export default app;