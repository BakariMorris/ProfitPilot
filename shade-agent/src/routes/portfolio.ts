import { Hono } from "hono";
import { agentAccountId, agent } from "@neardefi/shade-agent-js";
import { Evm } from "../utils/ethereum";
import { getEthereumPriceUSD, getCryptoPriceUSD } from "../utils/fetch-crypto-prices";
console.log('running portfolio');
const app = new Hono();

// Handle CORS preflight requests
app.options("*", (c) => {
  return c.text("", 204, {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Requested-With",
  });
});

// Helper function to fetch NEAR account balance via RPC
async function getNEARAccountBalance(accountId: string): Promise<{ balance: string; error?: string }> {
  try {
    const callId = Date.now();
    console.log(`[${callId}] Fetching NEAR balance for account: ${accountId}`);
    
    const rpcPayload = {
      jsonrpc: '2.0',
      id: 'dontcare',
      method: 'query',
      params: {
        request_type: 'view_account',
        finality: 'final',
        account_id: accountId,
      },
    };
    
    console.log(`[${callId}] RPC payload:`, rpcPayload);
    
    // Use NEAR RPC to get account balance
    const response = await fetch('https://rpc.testnet.near.org', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'User-Agent': 'NEAR-Portfolio-App/1.0',
        'Accept': 'application/json',
      },
      body: JSON.stringify(rpcPayload),
    });

    if (!response.ok) {
      throw new Error(`NEAR RPC responded with status: ${response.status}`);
    }

    const data = await response.json();
    console.log(`[${callId}] RPC response:`, data);
    
    if (data.error) {
      throw new Error(`NEAR RPC error: ${data.error.message}`);
    }

    // Convert from yoctoNEAR to NEAR (divide by 10^24)
    const balanceInYocto = data.result.amount;
    const balanceInNEAR = (parseFloat(balanceInYocto) / Math.pow(10, 24)).toFixed(6);
    
    console.log(`[${callId}] Balance conversion: ${balanceInYocto} yoctoNEAR -> ${balanceInNEAR} NEAR`);
    
    return { balance: balanceInNEAR };
  } catch (error) {
    console.error(`Error fetching NEAR balance for ${accountId}:`, error);
    return { balance: "0", error: error.message };
  }
}

// Function to fetch NEAR price (not included in existing crypto prices util)
async function getNEARPriceUSD(): Promise<number | null> {
  try {
    console.log("Fetching NEAR price from Coinbase...");
    const response = await fetch("https://api.coinbase.com/v2/prices/NEAR-USD/spot");
    if (!response.ok) {
      throw new Error(`Coinbase API error: ${response.status}`);
    }
    const data = await response.json();
    const price = parseFloat(data.data.amount);
    console.log(`NEAR Price: $${price}`);
    return price;
  } catch (error) {
    console.error("Error fetching NEAR price:", error);
    return null;
  }
}

interface WalletBalance {
  chain: string;
  address: string;
  balance: string;
  currency: string;
  balanceUSD?: number;
  error?: string;
}

interface PortfolioResponse {
  totalBalanceUSD: number;
  wallets: WalletBalance[];
  timestamp: string;
  success: boolean;
  error?: string;
}

app.get("/", async (c) => {
  try {
    // Get wallet account ID from query parameter
    const walletAccountId = c.req.query('walletAccountId');
    const requestId = Date.now();
    console.log(`[${requestId}] Getting portfolio balances for wallet:`, walletAccountId || "default agent account");
    console.log(`[${requestId}] Full request URL:`, c.req.url);
    
    const wallets: WalletBalance[] = [];
    let totalBalanceUSD = 0;
    let hasErrors = false;

    // Fetch prices in parallel for better performance
    const [nearPrice, ethPrice] = await Promise.all([
      getNEARPriceUSD(),
      getEthereumPriceUSD()
    ]);

    // Get NEAR Account Balance (connected wallet if provided, otherwise agent account)
    try {
      let nearBalance: WalletBalance;
      
      if (walletAccountId) {
        // Use connected wallet account ID
        console.log(`[${requestId}] Fetching NEAR balance for connected wallet:`, walletAccountId);
        const balanceResult = await getNEARAccountBalance(walletAccountId);
        
        if (balanceResult.error) {
          throw new Error(balanceResult.error);
        }
        
        const nearBalanceValue = parseFloat(balanceResult.balance);
        const nearBalanceUSD = nearPrice ? nearBalanceValue * nearPrice : 0;
        
        nearBalance = {
          chain: "NEAR",
          address: walletAccountId,
          balance: balanceResult.balance,
          currency: "NEAR",
          balanceUSD: nearBalanceUSD
        };
        
        console.log(`[${requestId}] NEAR balance result:`, {
          account: walletAccountId,
          balance: balanceResult.balance,
          balanceUSD: nearBalanceUSD,
          nearPrice: nearPrice
        });
      } else {
        // Fallback to agent account
        console.log("Fetching NEAR agent account balance...");
        const accountId = await agentAccountId();
        const balance = await agent("getBalance");
        
        const nearBalanceValue = parseFloat(balance.balance);
        const nearBalanceUSD = nearPrice ? nearBalanceValue * nearPrice : 0;
        
        nearBalance = {
          chain: "NEAR",
          address: accountId.accountId,
          balance: balance.balance,
          currency: "NEAR",
          balanceUSD: nearBalanceUSD
        };
      }
      
      wallets.push(nearBalance);
      totalBalanceUSD += nearBalanceUSD;
      console.log("NEAR balance:", nearBalance);
    } catch (error) {
      console.error("Error fetching NEAR balance:", error);
      wallets.push({
        chain: "NEAR",
        address: walletAccountId || "unknown",
        balance: "0",
        currency: "NEAR",
        error: `Failed to fetch NEAR balance: ${error}`
      });
      hasErrors = true;
    }

    // Get Ethereum Account Balance
    try {
      console.log("Fetching Ethereum account balance...");
      const contractId = process.env.NEXT_PUBLIC_contractId;
      
      if (!contractId) {
        console.warn("NEXT_PUBLIC_contractId not found, skipping ETH balance");
        wallets.push({
          chain: "Ethereum",
          address: "unknown",
          balance: "0",
          currency: "ETH",
          error: "Contract ID not configured"
        });
        hasErrors = true;
      } else {
        // Derive the Ethereum address
        const { address: senderAddress } = await Evm.deriveAddressAndPublicKey(
          contractId,
          "ethereum-1",
        );

        // Get the balance of the address
        const ethBalanceResult = await Evm.getBalance(senderAddress);
        
        // Convert ETH balance from Wei to ETH (divide by 10^18)
        const ethBalanceValue = parseFloat(ethBalanceResult.balance) / Math.pow(10, 18);
        const ethBalanceUSD = ethPrice ? ethBalanceValue * (ethPrice / 100) : 0; // ethPrice is in cents
        
        const ethBalance: WalletBalance = {
          chain: "Ethereum",
          address: senderAddress,
          balance: ethBalanceValue.toFixed(6), // Show 6 decimal places for ETH
          currency: "ETH",
          balanceUSD: ethBalanceUSD
        };
        
        wallets.push(ethBalance);
        totalBalanceUSD += ethBalanceUSD;
        console.log("ETH balance:", ethBalance);
      }
    } catch (error) {
      console.error("Error fetching ETH balance:", error);
      wallets.push({
        chain: "Ethereum",
        address: "unknown",
        balance: "0",
        currency: "ETH",
        error: `Failed to fetch ETH balance: ${error}`
      });
      hasErrors = true;
    }

    // TODO: Add other chain balances here (Solana, Polygon, etc.)
    // This can be extended based on the connected wallets

    // Determine success based on whether we retrieved at least one valid balance
    const validBalances = wallets.filter(wallet => !wallet.error && parseFloat(wallet.balance) >= 0);
    const isSuccess = validBalances.length > 0;

    const response: PortfolioResponse = {
      totalBalanceUSD,
      wallets,
      timestamp: new Date().toISOString(),
      success: isSuccess
    };

    if (hasErrors && isSuccess) {
      response.error = "Some wallet balances could not be retrieved, but at least one balance was successfully fetched";
    } else if (!isSuccess) {
      response.error = "Failed to retrieve any wallet balances";
    }

    return c.json(response, 200, {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
    });
    
  } catch (error) {
    console.error("Error getting portfolio balances:", error);
    return c.json({
      success: false,
      error: "Failed to get portfolio balances: " + error,
      totalBalanceUSD: 0,
      wallets: [],
      timestamp: new Date().toISOString()
    } as PortfolioResponse, 500, {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
    });
  }
});

// Route to get balance for a specific wallet address
app.post("/wallet", async (c) => {
  try {
    const body = await c.req.json();
    const { address, chain } = body;

    if (!address || !chain) {
      return c.json({
        success: false,
        error: "Address and chain are required"
      }, 400);
    }

    console.log(`Getting balance for ${chain} wallet: ${address}`);

    let balance: WalletBalance;

    switch (chain.toLowerCase()) {
      case "ethereum":
      case "eth":
        try {
          const ethBalanceResult = await Evm.getBalance(address);
          balance = {
            chain: "Ethereum",
            address,
            balance: ethBalanceResult.balance,
            currency: "ETH",
            balanceUSD: 0 // TODO: Add price conversion
          };
        } catch (error) {
          balance = {
            chain: "Ethereum",
            address,
            balance: "0",
            currency: "ETH",
            error: `Failed to fetch balance: ${error}`
          };
        }
        break;

      case "near":
        try {
          // For NEAR, we'd need to use NEAR RPC to get account balance
          // This is a placeholder - implement actual NEAR balance fetching
          balance = {
            chain: "NEAR",
            address,
            balance: "0",
            currency: "NEAR",
            error: "NEAR balance fetching not implemented for custom addresses"
          };
        } catch (error) {
          balance = {
            chain: "NEAR",
            address,
            balance: "0",
            currency: "NEAR",
            error: `Failed to fetch balance: ${error}`
          };
        }
        break;

      default:
        return c.json({
          success: false,
          error: `Unsupported chain: ${chain}`
        }, 400);
    }

    return c.json({
      success: true,
      balance,
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error("Error getting wallet balance:", error);
    return c.json({
      success: false,
      error: "Failed to get wallet balance: " + error,
      timestamp: new Date().toISOString()
    }, 500);
  }
});

export default app;