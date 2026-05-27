import { Injectable, Logger } from '@nestjs/common';
import { ethers } from 'ethers';
import { BlockchainService } from './blockchain.service';

export interface Balance {
  address: string;
  balance: string;
  formattedBalance: string;
  symbol: string;
  decimals: number;
}

export interface TokenBalance {
  address: string;
  tokenAddress: string;
  balance: string;
  formattedBalance: string;
  symbol: string;
  decimals: number;
}

@Injectable()
export class WalletBalanceService {
  private readonly logger = new Logger(WalletBalanceService.name);

  constructor(private blockchainService: BlockchainService) {}

  /**
   * Get native token balance for an address
   */
  async getNativeBalance(address: string): Promise<Balance> {
    try {
      const provider = this.blockchainService.getProvider();
      const balance = await provider.getBalance(address);
      const network = await provider.getNetwork();

      return {
        address,
        balance: balance.toString(),
        formattedBalance: ethers.formatEther(balance),
        symbol: 'ETH',
        decimals: 18,
      };
    } catch (error) {
      this.logger.error('Failed to get native balance', error);
      throw error;
    }
  }

  /**
   * Get ERC-20 token balance
   */
  async getTokenBalance(
    address: string,
    tokenAddress: string,
  ): Promise<TokenBalance> {
    try {
      const provider = this.blockchainService.getProvider();

      // ERC-20 ABI for balanceOf
      const erc20Abi = [
        'function balanceOf(address) view returns (uint256)',
        'function decimals() view returns (uint8)',
        'function symbol() view returns (string)',
      ];

      const tokenContract = new ethers.Contract(
        tokenAddress,
        erc20Abi,
        provider,
      );

      const [balance, decimals, symbol] = await Promise.all([
        tokenContract.balanceOf(address),
        tokenContract.decimals(),
        tokenContract.symbol(),
      ]);

      const formattedBalance = ethers.formatUnits(balance, decimals);

      return {
        address,
        tokenAddress,
        balance: balance.toString(),
        formattedBalance,
        symbol,
        decimals,
      };
    } catch (error) {
      this.logger.error('Failed to get token balance', error);
      throw error;
    }
  }

  /**
   * Get multiple token balances for an address
   */
  async getMultipleTokenBalances(
    address: string,
    tokenAddresses: string[],
  ): Promise<TokenBalance[]> {
    try {
      const balances = await Promise.all(
        tokenAddresses.map((tokenAddress) =>
          this.getTokenBalance(address, tokenAddress),
        ),
      );

      return balances;
    } catch (error) {
      this.logger.error('Failed to get multiple token balances', error);
      throw error;
    }
  }

  /**
   * Get total balance in USD (requires price oracle)
   */
  async getTotalBalanceInUSD(
    address: string,
    tokenAddresses: string[] = [],
  ): Promise<{ totalUSD: string; breakdown: any[] }> {
    try {
      const nativeBalance = await this.getNativeBalance(address);
      const tokenBalances = await this.getMultipleTokenBalances(
        address,
        tokenAddresses,
      );

      // Note: This requires integration with a price oracle (e.g., Chainlink, CoinGecko)
      // For now, return the breakdown without USD conversion
      const breakdown = [
        {
          type: 'native',
          address: nativeBalance.address,
          balance: nativeBalance.formattedBalance,
          symbol: nativeBalance.symbol,
          usdValue: '0', // TODO: Integrate price oracle
        },
        ...tokenBalances.map((tb) => ({
          type: 'token',
          address: tb.address,
          tokenAddress: tb.tokenAddress,
          balance: tb.formattedBalance,
          symbol: tb.symbol,
          usdValue: '0', // TODO: Integrate price oracle
        })),
      ];

      return {
        totalUSD: '0', // TODO: Sum USD values after price oracle integration
        breakdown,
      };
    } catch (error) {
      this.logger.error('Failed to get total balance in USD', error);
      throw error;
    }
  }

  /**
   * Check if address has sufficient balance
   */
  async hasSufficientBalance(
    address: string,
    requiredAmount: string,
  ): Promise<boolean> {
    try {
      const balance = await this.getNativeBalance(address);
      const balanceBig = ethers.parseEther(balance.formattedBalance);
      const requiredBig = ethers.parseEther(requiredAmount);

      return balanceBig >= requiredBig;
    } catch (error) {
      this.logger.error('Failed to check sufficient balance', error);
      throw error;
    }
  }

  /**
   * Get balance history (simplified - requires indexer)
   */
  async getBalanceHistory(
    address: string,
    fromBlock: number,
    toBlock: number,
  ): Promise<{ blockNumber: number; balance: string }[]> {
    try {
      const provider = this.blockchainService.getProvider();
      const history: { blockNumber: number; balance: string }[] = [];

      // Sample every 100 blocks to avoid too many requests
      for (let block = fromBlock; block <= toBlock; block += 100) {
        const balance = await provider.getBalance(address, block);
        history.push({
          blockNumber: block,
          balance: ethers.formatEther(balance),
        });
      }

      return history;
    } catch (error) {
      this.logger.error('Failed to get balance history', error);
      throw error;
    }
  }

  /**
   * Get wallet summary
   */
  async getWalletSummary(
    address: string,
    tokenAddresses: string[] = [],
  ): Promise<{
    address: string;
    nativeBalance: Balance;
    tokenBalances: TokenBalance[];
    totalBalanceUSD: string;
  }> {
    try {
      const [nativeBalance, tokenBalances, totalBalanceUSD] =
        await Promise.all([
          this.getNativeBalance(address),
          this.getMultipleTokenBalances(address, tokenAddresses),
          this.getTotalBalanceInUSD(address, tokenAddresses),
        ]);

      return {
        address,
        nativeBalance,
        tokenBalances,
        totalBalanceUSD: totalBalanceUSD.totalUSD,
      };
    } catch (error) {
      this.logger.error('Failed to get wallet summary', error);
      throw error;
    }
  }

  /**
   * Monitor balance changes (for event-driven updates)
   */
  async monitorBalanceChanges(
    address: string,
    callback: (balance: Balance) => void,
  ): Promise<() => void> {
    try {
      const provider = this.blockchainService.getProvider();

      // Listen to new blocks and check balance
      const listener = async (blockNumber: number) => {
        try {
          const balance = await this.getNativeBalance(address);
          callback(balance);
        } catch (error) {
          this.logger.error('Error in balance monitor callback', error);
        }
      };

      provider.on('block', listener);

      // Return cleanup function
      return () => {
        provider.off('block', listener);
      };
    } catch (error) {
      this.logger.error('Failed to monitor balance changes', error);
      throw error;
    }
  }
}
