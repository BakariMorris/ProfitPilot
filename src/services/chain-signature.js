/**
 * NEAR Chain Signature Integration
 * Handles multi-chain transaction signing via NEAR MPC
 */

import { contracts, chainAdapters } from "chainsig.js";
import { createPublicClient, http } from "viem";

// MPC Contract setup
const MPC_CONTRACT = new contracts.ChainSignatureContract({
  networkId: `testnet`,
  contractId: `v1.signer-prod.testnet`,
});

// Chain configurations
export const SUPPORTED_CHAINS = {
  ethereum: {
    rpcUrl: "https://sepolia.drpc.org",
    chainId: 11155111,
    name: "Ethereum Sepolia"
  },
  polygon: {
    rpcUrl: "https://rpc-mumbai.maticvigil.com",
    chainId: 80001,
    name: "Polygon Mumbai"
  },
  avalanche: {
    rpcUrl: "https://api.avax-test.network/ext/bc/C/rpc",
    chainId: 43113,
    name: "Avalanche Fuji"
  }
};

/**
 * Chain Signature Service for multi-chain transactions
 */
export class ChainSignatureService {
  constructor() {
    this.adapters = {};
    this.initializeAdapters();
  }

  /**
   * Initialize chain adapters for supported chains
   */
  initializeAdapters() {
    Object.keys(SUPPORTED_CHAINS).forEach(chainName => {
      const config = SUPPORTED_CHAINS[chainName];
      const publicClient = createPublicClient({
        transport: http(config.rpcUrl),
      });

      this.adapters[chainName] = new chainAdapters.evm.EVM({
        publicClient,
        contract: MPC_CONTRACT,
      });
    });
  }

  /**
   * Get chain adapter for a specific chain
   */
  getAdapter(chainName) {
    const adapter = this.adapters[chainName.toLowerCase()];
    if (!adapter) {
      throw new Error(`Unsupported chain: ${chainName}`);
    }
    return adapter;
  }

  /**
   * Derive address and public key for a specific chain
   */
  async deriveAddressAndPublicKey(contractId, path) {
    try {
      const chainName = path.split('-')[0]; // e.g., "ethereum-1" -> "ethereum"
      const adapter = this.getAdapter(chainName);
      
      return await adapter.deriveAddressAndPublicKey(contractId, path);
    } catch (error) {
      console.error('Address derivation failed:', error);
      throw error;
    }
  }

  /**
   * Get balance for a derived address
   */
  async getBalance(chainName, address) {
    try {
      const adapter = this.getAdapter(chainName);
      return await adapter.getBalance(address);
    } catch (error) {
      console.error('Balance fetch failed:', error);
      throw error;
    }
  }

  /**
   * Prepare transaction for signing
   */
  async prepareTransaction(chainName, transactionParams) {
    try {
      const adapter = this.getAdapter(chainName);
      return await adapter.prepareTransactionForSigning(transactionParams);
    } catch (error) {
      console.error('Transaction preparation failed:', error);
      throw error;
    }
  }

  /**
   * Finalize transaction with signatures
   */
  finalizeTransaction(chainName, { transaction, rsvSignatures }) {
    try {
      const adapter = this.getAdapter(chainName);
      return adapter.finalizeTransactionSigning({
        transaction,
        rsvSignatures,
      });
    } catch (error) {
      console.error('Transaction finalization failed:', error);
      throw error;
    }
  }

  /**
   * Broadcast signed transaction
   */
  async broadcastTransaction(chainName, signedTransaction) {
    try {
      const adapter = this.getAdapter(chainName);
      return await adapter.broadcastTx(signedTransaction);
    } catch (error) {
      console.error('Transaction broadcast failed:', error);
      throw error;
    }
  }

  /**
   * Execute a complete transaction flow
   */
  async executeTransaction(chainName, contractId, transactionParams, signatureCallback) {
    try {
      // 1. Derive address
      const path = `${chainName}-1`;
      const { address } = await this.deriveAddressAndPublicKey(contractId, path);

      // 2. Prepare transaction
      const { transaction, hashesToSign } = await this.prepareTransaction(chainName, {
        from: address,
        ...transactionParams
      });

      // 3. Request signature
      if (!signatureCallback || typeof signatureCallback !== 'function') {
        throw new Error('Signature callback is required');
      }

      const signature = await signatureCallback(path, hashesToSign[0]);

      // 4. Finalize transaction
      const signedTransaction = this.finalizeTransaction(chainName, {
        transaction,
        rsvSignatures: [signature]
      });

      // 5. Broadcast transaction
      const result = await this.broadcastTransaction(chainName, signedTransaction);

      return {
        success: true,
        txHash: result.hash,
        address,
        result
      };

    } catch (error) {
      console.error('Transaction execution failed:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Get supported chains
   */
  getSupportedChains() {
    return Object.keys(SUPPORTED_CHAINS).map(key => ({
      key,
      ...SUPPORTED_CHAINS[key]
    }));
  }

  /**
   * Validate chain name
   */
  isChainSupported(chainName) {
    return chainName && SUPPORTED_CHAINS[chainName.toLowerCase()] !== undefined;
  }
}

export const chainSignature = new ChainSignatureService();