/**
 * NEAR Intents Service
 * Handles cross-chain swaps using NEAR Intents and 1-Click API
 */

import { OpenAPI, OneClickService } from '@defuse-protocol/one-click-sdk-typescript';
import { KeyPairSigner } from '@near-js/signers';
import { JsonRpcProvider } from '@near-js/providers';
import { Account } from '@near-js/accounts';
import { NEAR } from '@near-js/tokens';

// Configure the 1-Click API
OpenAPI.BASE = 'https://1click.chaindefuser.com';

export class NearIntentsService {
  constructor() {
    this.isInitialized = false;
    this.account = null;
  }

  /**
   * Initialize the NEAR account for swaps
   */
  async initialize(accountId, privateKey) {
    try {
      // Create signer from private key
      const signer = KeyPairSigner.fromSecretKey(privateKey);

      // Create provider for RPC connection to NEAR Blockchain
      const provider = new JsonRpcProvider({
        url: process.env.NEXT_PUBLIC_NEAR_NETWORK === 'mainnet' 
          ? 'https://rpc.mainnet.fastnear.com'
          : 'https://rpc.testnet.fastnear.com',
      });

      // Instantiate NEAR account to perform actions on the blockchain
      this.account = new Account(accountId, provider, signer);
      this.isInitialized = true;

      return {
        success: true,
        message: 'NEAR Intents service initialized successfully',
        accountId
      };
    } catch (error) {
      console.error('Failed to initialize NEAR Intents service:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Get available tokens for swapping
   */
  async getTokens() {
    try {
      console.log('Fetching available tokens from 1-Click API...');
      const tokens = await OneClickService.getTokens();
      
      // Group tokens by blockchain for better organization
      const tokensByBlockchain = tokens.reduce((acc, token) => {
        if (!acc[token.blockchain]) {
          acc[token.blockchain] = [];
        }
        acc[token.blockchain].push(token);
        return acc;
      }, {});

      return {
        success: true,
        tokens: tokens,
        tokensByBlockchain: tokensByBlockchain
      };
    } catch (error) {
      console.error('Failed to get tokens:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Get a quote for a swap
   */
  async getQuote(swapParams) {
    try {
      const {
        senderAddress,
        recipientAddress,
        originAsset,
        destinationAsset,
        amount,
        isTest = false,
        slippageTolerance = 100, // 1%
        swapType = 'EXACT_INPUT'
      } = swapParams;

      console.log('Getting quote for swap:', {
        originAsset,
        destinationAsset,
        amount,
        senderAddress,
        recipientAddress
      });

      const quoteRequest = {
        dry: isTest,
        swapType: swapType === 'EXACT_INPUT' ? 'EXACT_INPUT' : 'EXACT_OUTPUT',
        slippageTolerance,
        originAsset,
        depositType: 'ORIGIN_CHAIN',
        destinationAsset,
        amount,
        refundTo: senderAddress,
        refundType: 'ORIGIN_CHAIN',
        recipient: recipientAddress,
        recipientType: 'DESTINATION_CHAIN',
        deadline: new Date(Date.now() + 3 * 60 * 1000).toISOString(), // 3 minutes from now
        referral: "ai-investment-copilot",
        quoteWaitingTimeMs: 5000,
      };

      const quote = await OneClickService.getQuote(quoteRequest);
      
      return {
        success: true,
        quote: quote.quote,
        depositAddress: quote.quote?.depositAddress,
        amountIn: quote.quote?.amountInFormatted,
        amountOut: quote.quote?.amountOutFormatted,
        swapCost: {
          amountInUsd: quote.quote?.amountInUsd,
          amountOutUsd: quote.quote?.amountOutUsd,
          costUsd: (Number(quote.quote?.amountInUsd || 0) - Number(quote.quote?.amountOutUsd || 0)).toFixed(4)
        }
      };
    } catch (error) {
      console.error('Failed to get quote:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Execute a swap by sending tokens to the deposit address
   */
  async executeSwap(depositAddress, amount, token = NEAR) {
    try {
      if (!this.isInitialized || !this.account) {
        throw new Error('NEAR Intents service not initialized');
      }

      console.log(`Sending ${amount} tokens to deposit address: ${depositAddress}`);

      const result = await this.account.transfer({
        token: token,
        amount: amount,
        receiverId: depositAddress,
      });

      return {
        success: true,
        transactionHash: result.transaction.hash,
        result: result,
        explorerUrl: `https://nearblocks.io/txns/${result.transaction.hash}`
      };
    } catch (error) {
      console.error('Failed to execute swap:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Check the status of a swap
   */
  async checkSwapStatus(depositAddress) {
    try {
      const status = await OneClickService.getExecutionStatus(depositAddress);
      
      return {
        success: true,
        status: status.status,
        details: status,
        explorerUrl: `https://explorer.near-intents.org/transactions/${depositAddress}`
      };
    } catch (error) {
      console.error('Failed to check swap status:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Poll swap status until completion
   */
  async pollSwapStatus(depositAddress, maxAttempts = 60, intervalMs = 5000) {
    console.log(`Starting status polling for deposit: ${depositAddress}`);
    
    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      try {
        const statusResult = await this.checkSwapStatus(depositAddress);
        
        if (!statusResult.success) {
          console.log(`Status check failed: ${statusResult.error}`);
          await new Promise(resolve => setTimeout(resolve, intervalMs));
          continue;
        }

        const { status, details } = statusResult;
        console.log(`Attempt ${attempt + 1}: Status = ${status}`);

        if (status === 'SUCCESS') {
          console.log('🎉 Swap completed successfully!');
          return {
            success: true,
            status: 'SUCCESS',
            details: details,
            explorerUrl: statusResult.explorerUrl
          };
        }

        if (status === 'REFUNDED') {
          console.log('❌ Swap was refunded');
          return {
            success: false,
            status: 'REFUNDED',
            details: details,
            explorerUrl: statusResult.explorerUrl
          };
        }

        // Continue polling for other statuses
        await new Promise(resolve => setTimeout(resolve, intervalMs));
        
      } catch (error) {
        console.error(`Error during status polling attempt ${attempt + 1}:`, error);
        await new Promise(resolve => setTimeout(resolve, intervalMs));
      }
    }

    return {
      success: false,
      status: 'TIMEOUT',
      error: 'Polling timed out after maximum attempts'
    };
  }

  /**
   * Perform a complete swap workflow
   */
  async performFullSwap(swapParams) {
    try {
      const {
        senderAddress,
        recipientAddress,
        originAsset,
        destinationAsset,
        amount,
        onStatusUpdate
      } = swapParams;

      // Step 1: Get quote
      if (onStatusUpdate) onStatusUpdate('Getting quote...', 'quote');
      const quoteResult = await this.getQuote({
        senderAddress,
        recipientAddress,
        originAsset,
        destinationAsset,
        amount,
        isTest: false
      });

      if (!quoteResult.success) {
        throw new Error(`Quote failed: ${quoteResult.error}`);
      }

      const { depositAddress, quote } = quoteResult;
      if (!depositAddress) {
        throw new Error('No deposit address received from quote');
      }

      // Step 2: Execute swap (send deposit)
      if (onStatusUpdate) onStatusUpdate('Sending deposit...', 'deposit', { quote: quoteResult });
      const swapResult = await this.executeSwap(depositAddress, amount);

      if (!swapResult.success) {
        throw new Error(`Swap execution failed: ${swapResult.error}`);
      }

      // Step 3: Poll for completion
      if (onStatusUpdate) onStatusUpdate('Monitoring swap status...', 'status', { 
        transactionHash: swapResult.transactionHash 
      });
      
      // Wait a bit before starting status checks
      await new Promise(resolve => setTimeout(resolve, 5000));
      
      const finalStatus = await this.pollSwapStatus(depositAddress);

      return {
        success: finalStatus.success,
        quote: quoteResult,
        deposit: swapResult,
        status: finalStatus,
        summary: {
          amountIn: quoteResult.amountIn,
          amountOut: quoteResult.amountOut,
          swapCost: quoteResult.swapCost,
          transactionHash: swapResult.transactionHash,
          finalStatus: finalStatus.status,
          explorerUrl: finalStatus.explorerUrl
        }
      };

    } catch (error) {
      console.error('Full swap failed:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Get common token configurations for AI parsing
   */
  getCommonTokens() {
    return {
      NEAR: "nep141:wrap.near",
      USDC: "nep141:usdc.tether-token.near", 
      USDT: "nep141:usdt.tether-token.near",
      ETH: "nep141:aurora", 
      BTC: "nep141:bitcoin.near",
      ARB: "nep141:arb-0x912ce59144191c1204e64559fe8253a0e49e6548.omft.near"
    };
  }

  /**
   * Parse asset string to get proper assetId
   */
  parseAsset(assetString) {
    const commonTokens = this.getCommonTokens();
    
    // Try exact match first
    const upperAsset = assetString.toUpperCase();
    if (commonTokens[upperAsset]) {
      return commonTokens[upperAsset];
    }

    // If it's already in the correct format, return as is
    if (assetString.startsWith('nep141:')) {
      return assetString;
    }

    // Default to NEAR if not found
    console.warn(`Asset ${assetString} not found, defaulting to NEAR`);
    return commonTokens.NEAR;
  }
}

export const nearIntents = new NearIntentsService();