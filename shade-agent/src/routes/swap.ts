import { Hono } from "hono";
import { OpenAPI, OneClickService } from '@defuse-protocol/one-click-sdk-typescript';
import { KeyPairSigner } from '@near-js/signers';
import { JsonRpcProvider } from '@near-js/providers';
import { Account } from '@near-js/accounts';
import { NEAR } from '@near-js/tokens';

const app = new Hono();

// Configure the 1-Click API
OpenAPI.BASE = 'https://1click.chaindefuser.com';

// Helper function to get NEAR account
async function getNearAccount(accountId: string, privateKey: string) {
  const signer = KeyPairSigner.fromSecretKey(privateKey as any);
  const provider = new JsonRpcProvider({
    url: process.env.NEXT_PUBLIC_NEAR_NETWORK === 'mainnet' 
      ? 'https://rpc.mainnet.fastnear.com'
      : 'https://rpc.testnet.fastnear.com',
  });
  return new Account(accountId, provider as any, signer);
}

// Get available tokens
app.get("/tokens", async (c) => {
  try {
    console.log("Getting available tokens for swapping...");
    
    const tokens = await OneClickService.getTokens();
    
    // Group tokens by blockchain
    const tokensByBlockchain = tokens.reduce((acc: any, token: any) => {
      if (!acc[token.blockchain]) {
        acc[token.blockchain] = [];
      }
      acc[token.blockchain].push(token);
      return acc;
    }, {});

    return c.json({
      success: true,
      tokens: tokens,
      tokensByBlockchain: tokensByBlockchain,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error("Error getting tokens:", error);
    return c.json({
      success: false,
      error: "Failed to get tokens: " + error,
      timestamp: new Date().toISOString()
    }, 500);
  }
});

// Get quote for swap
app.post("/quote", async (c) => {
  try {
    console.log("Getting swap quote...");
    
    const body = await c.req.json();
    const {
      senderAddress,
      recipientAddress,
      originAsset,
      destinationAsset,
      amount,
      isTest = false,
      slippageTolerance = 100
    } = body;

    console.log("Quote request:", {
      originAsset,
      destinationAsset,
      amount,
      senderAddress,
      recipientAddress
    });

    const quoteRequest = {
      dry: isTest,
      swapType: "EXACT_INPUT" as const,
      slippageTolerance,
      originAsset,
      depositType: "ORIGIN_CHAIN" as const,
      destinationAsset,
      amount,
      refundTo: senderAddress,
      refundType: "ORIGIN_CHAIN" as const,
      recipient: recipientAddress,
      recipientType: "DESTINATION_CHAIN" as const,
      deadline: new Date(Date.now() + 3 * 60 * 1000).toISOString(),
      referral: "ai-investment-copilot",
      quoteWaitingTimeMs: 5000,
    };

    const quote = await OneClickService.getQuote(quoteRequest);
    
    const swapCost = {
      amountInUsd: quote.quote?.amountInUsd || 0,
      amountOutUsd: quote.quote?.amountOutUsd || 0,
      costUsd: (Number(quote.quote?.amountInUsd || 0) - Number(quote.quote?.amountOutUsd || 0)).toFixed(4)
    };

    return c.json({
      success: true,
      quote: quote.quote,
      depositAddress: quote.quote?.depositAddress,
      amountIn: quote.quote?.amountInFormatted,
      amountOut: quote.quote?.amountOutFormatted,
      swapCost: swapCost,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error("Error getting quote:", error);
    return c.json({
      success: false,
      error: "Failed to get quote: " + error,
      timestamp: new Date().toISOString()
    }, 500);
  }
});

// Execute swap
app.post("/execute", async (c) => {
  try {
    console.log("Executing swap...");
    
    const body = await c.req.json();
    const {
      senderAddress,
      senderPrivateKey,
      depositAddress,
      amount
    } = body;

    if (!senderPrivateKey) {
      throw new Error("Private key is required for swap execution");
    }

    console.log(`Sending ${amount} NEAR to deposit address: ${depositAddress}`);

    const account = await getNearAccount(senderAddress, senderPrivateKey);
    
    const result = await account.transfer({
      token: NEAR,
      amount: amount,
      receiverId: depositAddress,
    });

    return c.json({
      success: true,
      transactionHash: result.transaction.hash,
      explorerUrl: `https://nearblocks.io/txns/${result.transaction.hash}`,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error("Error executing swap:", error);
    return c.json({
      success: false,
      error: "Failed to execute swap: " + error,
      timestamp: new Date().toISOString()
    }, 500);
  }
});

// Check swap status
app.get("/status/:depositAddress", async (c) => {
  try {
    const depositAddress = c.req.param('depositAddress');
    console.log(`Checking status for deposit: ${depositAddress}`);
    
    const status = await OneClickService.getExecutionStatus(depositAddress);
    
    return c.json({
      success: true,
      status: status.status,
      details: status,
      explorerUrl: `https://explorer.near-intents.org/transactions/${depositAddress}`,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error("Error checking swap status:", error);
    return c.json({
      success: false,
      error: "Failed to check swap status: " + error,
      timestamp: new Date().toISOString()
    }, 500);
  }
});

// Full swap workflow
app.post("/full-swap", async (c) => {
  try {
    console.log("Starting full swap workflow...");
    
    const body = await c.req.json();
    const {
      senderAddress,
      senderPrivateKey,
      recipientAddress,
      originAsset,
      destinationAsset,
      amount
    } = body;

    if (!senderPrivateKey) {
      throw new Error("Private key is required for swap execution");
    }

    // Step 1: Get quote
    console.log("Step 1: Getting quote...");
    const quoteRequest = {
      dry: false,
      swapType: "EXACT_INPUT" as const,
      slippageTolerance: 100,
      originAsset,
      depositType: "ORIGIN_CHAIN" as const,
      destinationAsset,
      amount,
      refundTo: senderAddress,
      refundType: "ORIGIN_CHAIN" as const,
      recipient: recipientAddress,
      recipientType: "DESTINATION_CHAIN" as const,
      deadline: new Date(Date.now() + 3 * 60 * 1000).toISOString(),
      referral: "ai-investment-copilot",
      quoteWaitingTimeMs: 5000,
    };

    const quote = await OneClickService.getQuote(quoteRequest);
    const depositAddress = quote.quote?.depositAddress;
    
    if (!depositAddress) {
      throw new Error("No deposit address received from quote");
    }

    console.log(`Quote: ${quote.quote?.amountInFormatted} → ${quote.quote?.amountOutFormatted}`);
    console.log(`Deposit address: ${depositAddress}`);

    // Step 2: Execute swap
    console.log("Step 2: Sending deposit...");
    const account = await getNearAccount(senderAddress, senderPrivateKey);
    
    const swapResult = await account.transfer({
      token: NEAR,
      amount: amount,
      receiverId: depositAddress,
    });

    console.log(`Deposit sent! Transaction: ${swapResult.transaction.hash}`);

    // Step 3: Monitor status (basic check)
    console.log("Step 3: Checking initial status...");
    await new Promise(resolve => setTimeout(resolve, 3000)); // Wait 3 seconds
    
    const initialStatus = await OneClickService.getExecutionStatus(depositAddress);

    const swapCost = {
      amountInUsd: quote.quote?.amountInUsd || 0,
      amountOutUsd: quote.quote?.amountOutUsd || 0,
      costUsd: (Number(quote.quote?.amountInUsd || 0) - Number(quote.quote?.amountOutUsd || 0)).toFixed(4)
    };

    return c.json({
      success: true,
      quote: {
        amountIn: quote.quote?.amountInFormatted,
        amountOut: quote.quote?.amountOutFormatted,
        swapCost: swapCost
      },
      deposit: {
        transactionHash: swapResult.transaction.hash,
        explorerUrl: `https://nearblocks.io/txns/${swapResult.transaction.hash}`
      },
      status: {
        current: initialStatus.status,
        explorerUrl: `https://explorer.near-intents.org/transactions/${depositAddress}`
      },
      depositAddress: depositAddress,
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error("Full swap failed:", error);
    return c.json({
      success: false,
      error: "Full swap failed: " + error,
      timestamp: new Date().toISOString()
    }, 500);
  }
});

export default app;