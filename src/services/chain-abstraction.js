import { Account } from '@near-js/accounts';
import { JsonRpcProvider } from '@near-js/providers';
import { KeyPairSigner } from '@near-js/signers';
import { NEAR } from '@near-js/tokens';
import { setupWalletSelector } from '@near-wallet-selector/core';
import { setupModal } from '@near-wallet-selector/modal-ui';
import { setupMyNearWallet } from '@near-wallet-selector/my-near-wallet';
import { setupEthereumWallets } from '@near-wallet-selector/ethereum-wallets';

export class ChainAbstractionService {
  constructor() {
    this.nearConnection = null;
    this.walletSelector = null;
    this.activeChains = new Map();
    this.supportedChains = {
      near: { name: 'NEAR', nativeToken: 'NEAR' },
      ethereum: { name: 'Ethereum', nativeToken: 'ETH' },
      solana: { name: 'Solana', nativeToken: 'SOL' },
      polygon: { name: 'Polygon', nativeToken: 'MATIC' }
    };
  }

  async initialize() {
    try {
      await this.initializeNEAR();
      await this.setupMultiChainWallets();
      return { success: true };
    } catch (error) {
      console.error('Chain abstraction initialization error:', error);
      return { success: false, error: error.message };
    }
  }

  async initializeNEAR() {
    const network = process.env.NEXT_PUBLIC_NEAR_NETWORK || 'testnet';
    const rpcUrl = process.env.NEXT_PUBLIC_NEAR_RPC_URL || 
      (network === 'mainnet' ? 'https://rpc.mainnet.fastnear.com' : 'https://rpc.testnet.fastnear.com');
    
    this.nearProvider = new JsonRpcProvider({ url: rpcUrl });
    
    this.activeChains.set('near', {
      provider: this.nearProvider,
      status: 'connected'
    });
  }

  async setupMultiChainWallets() {
    this.walletSelector = await setupWalletSelector({
      network: process.env.NEXT_PUBLIC_NEAR_NETWORK || 'testnet',
      modules: [
        setupMyNearWallet(),
        setupEthereumWallets({
          wagmiConfig: {
            chains: ['ethereum', 'polygon']
          },
          alwaysOnboardDuringSignIn: true
        })
      ]
    });

    const modal = setupModal(this.walletSelector, {
      contractId: process.env.NEXT_PUBLIC_CONTRACT_NAME || 'hello.near-examples.testnet'
    });

    this.walletModal = modal;
  }

  async executeInvestmentPlan(parsedCommand) {
    const { actions } = parsedCommand;
    const results = [];

    for (const action of actions) {
      try {
        const result = await this.executeAction(action);
        results.push({ action, result, status: 'success' });
      } catch (error) {
        console.error(`Action failed:`, action, error);
        results.push({ action, result: null, status: 'failed', error: error.message });
      }
    }

    return {
      success: results.every(r => r.status === 'success'),
      results,
      summary: this.generateExecutionSummary(results)
    };
  }

  async executeAction(action) {
    switch (action.chain) {
      case 'near':
        return await this.executeNEARAction(action);
      case 'ethereum':
        return await this.executeEthereumAction(action);
      case 'solana':
        return await this.executeSolanaAction(action);
      case 'polygon':
        return await this.executePolygonAction(action);
      default:
        throw new Error(`Unsupported chain: ${action.chain}`);
    }
  }

  async executeNEARAction(action) {
    const wallet = await this.walletSelector.wallet();
    
    switch (action.type) {
      case 'invest':
        return await this.nearSwapTokens(action);
      case 'stake':
        return await this.nearStakeTokens(action);
      case 'hold':
        return await this.nearHoldTokens(action);
      default:
        throw new Error(`Unsupported NEAR action: ${action.type}`);
    }
  }

  async nearSwapTokens(action) {
    const contractId = 'ref-finance-101.testnet';
    const accountId = await this.getAccountId();
    
    if (!accountId) {
      throw new Error('No account connected');
    }

    // Create account instance with provider
    const account = new Account(accountId, this.nearProvider);
    
    const result = await account.callFunction({
      contractId,
      methodName: 'swap',
      args: {
        actions: [{
          pool_id: this.getPoolId(action.asset),
          token_in: 'near',
          amount_in: this.parseAmount(action.amount),
          token_out: action.asset.toLowerCase(),
          min_amount_out: '1'
        }]
      },
      gas: '300000000000000',
      attachedDeposit: this.parseAmount(action.amount)
    });

    return {
      transactionId: result.transaction.hash,
      amount: action.amount,
      asset: action.asset,
      chain: 'near'
    };
  }

  async nearStakeTokens(action) {
    const validatorId = 'astro-stakers.poolv1.near';
    const accountId = await this.getAccountId();
    
    if (!accountId) {
      throw new Error('No account connected');
    }

    // Create account instance with provider
    const account = new Account(accountId, this.nearProvider);
    
    const result = await account.callFunction({
      contractId: validatorId,
      methodName: 'deposit_and_stake',
      args: {},
      gas: '300000000000000',
      attachedDeposit: this.parseAmount(action.amount)
    });

    return {
      transactionId: result.transaction.hash,
      amount: action.amount,
      validator: validatorId,
      chain: 'near'
    };
  }

  async nearHoldTokens(action) {
    return {
      action: 'hold',
      amount: action.amount,
      asset: action.asset,
      chain: 'near',
      message: 'Tokens held in wallet'
    };
  }

  async executeEthereumAction(action) {
    throw new Error('Ethereum integration requires Web3Modal setup - placeholder for cross-chain bridge');
  }

  async executeSolanaAction(action) {
    throw new Error('Solana integration requires additional setup - placeholder for cross-chain bridge');
  }

  async executePolygonAction(action) {
    throw new Error('Polygon integration requires Web3Modal setup - placeholder for cross-chain bridge');
  }

  async getAccountId() {
    const wallet = await this.walletSelector.wallet();
    const accounts = await wallet.getAccounts();
    return accounts[0]?.accountId;
  }

  parseAmount(amount) {
    return NEAR.toUnits(amount.toString());
  }

  getPoolId(asset) {
    const pools = {
      'USDC': 1,
      'ETH': 2,
      'BTC': 3
    };
    return pools[asset] || 1;
  }

  generateExecutionSummary(results) {
    const successful = results.filter(r => r.status === 'success').length;
    const failed = results.filter(r => r.status === 'failed').length;
    const totalValue = results.reduce((sum, r) => {
      return r.action ? sum + (r.action.amount || 0) : sum;
    }, 0);

    return {
      totalTransactions: results.length,
      successful,
      failed,
      totalValue,
      chains: [...new Set(results.map(r => r.action?.chain).filter(Boolean))],
      timestamp: new Date().toISOString()
    };
  }

  async getPortfolioBalance() {
    const balances = {};
    
    for (const [chainName, chainData] of this.activeChains) {
      try {
        balances[chainName] = await this.getChainBalance(chainName);
      } catch (error) {
        console.error(`Failed to get ${chainName} balance:`, error);
        balances[chainName] = { error: error.message };
      }
    }

    return balances;
  }

  async getChainBalance(chainName) {
    switch (chainName) {
      case 'near':
        return await this.getNEARBalance();
      default:
        return { balance: '0', tokens: [] };
    }
  }

  async getNEARBalance() {
    try {
      const accountId = await this.getAccountId();
      if (!accountId) return { balance: '0', tokens: [] };

      const account = new Account(accountId, this.nearProvider);
      const balance = await account.getAccountBalance();
      
      return {
        balance: NEAR.toDecimal(balance.available),
        currency: 'NEAR',
        tokens: []
      };
    } catch (error) {
      return { balance: '0', tokens: [], error: error.message };
    }
  }

  getSupportedChains() {
    return Object.keys(this.supportedChains);
  }

  getChainInfo(chainName) {
    return this.supportedChains[chainName];
  }
}

export const chainAbstraction = new ChainAbstractionService();