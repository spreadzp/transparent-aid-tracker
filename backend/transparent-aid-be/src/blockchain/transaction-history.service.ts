import { Injectable, Logger } from '@nestjs/common';
import { ethers } from 'ethers';
import { BlockchainService } from './blockchain.service';

export interface Transaction {
  hash: string;
  from: string;
  to: string;
  value: string;
  blockNumber: number;
  timestamp?: number;
  status: 'pending' | 'confirmed' | 'failed';
  gasUsed?: string;
  gasPrice?: string;
}

export interface TransactionFilter {
  from?: string;
  to?: string;
  fromBlock?: number;
  toBlock?: number;
  limit?: number;
}

@Injectable()
export class TransactionHistoryService {
  private readonly logger = new Logger(TransactionHistoryService.name);

  constructor(private blockchainService: BlockchainService) { }

  /**
   * Get transaction by hash
   */
  async getTransaction(txHash: string): Promise<Transaction> {
    try {
      const provider = this.blockchainService.getProvider();
      const tx = await provider.getTransaction(txHash);

      if (!tx) {
        throw new Error('Transaction not found');
      }

      const receipt = await provider.getTransactionReceipt(txHash);

      let status: 'pending' | 'confirmed' | 'failed' = 'pending';
      let gasUsed: string | undefined;
      let blockNumber: number | undefined;
      let timestamp: number | undefined;

      if (receipt) {
        status = receipt.status === 1 ? 'confirmed' : 'failed';
        gasUsed = receipt.gasUsed.toString();
        blockNumber = receipt.blockNumber;

        const block = await provider.getBlock(receipt.blockNumber);
        timestamp = block?.timestamp;
      } else {
        blockNumber = tx.blockNumber || undefined;
        if (blockNumber) {
          const block = await provider.getBlock(blockNumber);
          timestamp = block?.timestamp;
        }
      }

      return {
        hash: tx.hash,
        from: tx.from,
        to: tx.to || '',
        value: ethers.formatEther(tx.value),
        blockNumber: blockNumber || 0,
        timestamp,
        status,
        gasUsed,
        gasPrice: tx.gasPrice?.toString(),
      };
    } catch (error) {
      this.logger.error('Failed to get transaction', error);
      throw error;
    }
  }

  /**
   * Get transaction history for an address
   */
  async getTransactionHistory(
    address: string,
    filter: TransactionFilter = {},
  ): Promise<Transaction[]> {
    try {
      const provider = this.blockchainService.getProvider();
      const latestBlock = await provider.getBlockNumber();

      const fromBlock = filter.fromBlock || Math.max(0, latestBlock - 1000);
      const toBlock = filter.toBlock || latestBlock;
      const limit = filter.limit || 100;

      const transactions: Transaction[] = [];

      // Scan blocks for transactions involving the address
      // Note: This is a simplified approach. For production, use an indexer like The Graph
      for (let block = toBlock; block >= fromBlock && transactions.length < limit; block--) {
        try {
          const blockData = await provider.getBlock(block, true);

          if (!blockData || !blockData.transactions) {
            continue;
          }

          for (const txHash of blockData.transactions) {
            const fullTx = await provider.getTransaction(txHash);

            if (!fullTx) continue;

            if (
              fullTx.from.toLowerCase() === address.toLowerCase() ||
              (fullTx.to && fullTx.to.toLowerCase() === address.toLowerCase())
            ) {
              const receipt = await provider.getTransactionReceipt(txHash);
              const status = receipt
                ? receipt.status === 1
                  ? 'confirmed'
                  : 'failed'
                : 'pending';

              transactions.push({
                hash: fullTx.hash,
                from: fullTx.from,
                to: fullTx.to || '',
                value: ethers.formatEther(fullTx.value),
                blockNumber: blockData.number,
                timestamp: blockData.timestamp,
                status,
                gasUsed: receipt?.gasUsed.toString(),
                gasPrice: fullTx.gasPrice?.toString(),
              });

              if (transactions.length >= limit) {
                break;
              }
            }
          }
        } catch (error) {
          this.logger.error(`Error processing block ${block}`, error);
        }
      }

      return transactions;
    } catch (error) {
      this.logger.error('Failed to get transaction history', error);
      throw error;
    }
  }

  /**
   * Get sent transactions for an address
   */
  async getSentTransactions(
    address: string,
    filter: TransactionFilter = {},
  ): Promise<Transaction[]> {
    const history = await this.getTransactionHistory(address, filter);
    return history.filter(
      (tx) => tx.from.toLowerCase() === address.toLowerCase(),
    );
  }

  /**
   * Get received transactions for an address
   */
  async getReceivedTransactions(
    address: string,
    filter: TransactionFilter = {},
  ): Promise<Transaction[]> {
    const history = await this.getTransactionHistory(address, filter);
    return history.filter(
      (tx) => tx.to && tx.to.toLowerCase() === address.toLowerCase(),
    );
  }

  /**
   * Get transaction count (nonce) for an address
   */
  async getTransactionCount(address: string): Promise<number> {
    try {
      const provider = this.blockchainService.getProvider();
      const count = await provider.getTransactionCount(address);
      return Number(count);
    } catch (error) {
      this.logger.error('Failed to get transaction count', error);
      throw error;
    }
  }

  /**
   * Get pending transactions for an address
   */
  async getPendingTransactions(address: string): Promise<Transaction[]> {
    try {
      const provider = this.blockchainService.getProvider();
      const pendingBlock = await provider.getBlock('pending', true);

      if (!pendingBlock || !pendingBlock.transactions) {
        return [];
      }

      const transactions: Transaction[] = [];

      for (const txHash of pendingBlock.transactions) {
        const fullTx = await provider.getTransaction(txHash);

        if (!fullTx) continue;

        if (fullTx.from.toLowerCase() === address.toLowerCase()) {
          transactions.push({
            hash: fullTx.hash,
            from: fullTx.from,
            to: fullTx.to || '',
            value: ethers.formatEther(fullTx.value),
            blockNumber: 0,
            status: 'pending',
            gasPrice: fullTx.gasPrice?.toString(),
          });
        }
      }

      return transactions;
    } catch (error) {
      this.logger.error('Failed to get pending transactions', error);
      throw error;
    }
  }

  /**
   * Get transaction statistics for an address
   */
  async getTransactionStatistics(
    address: string,
    fromBlock?: number,
  ): Promise<{
    totalTransactions: number;
    sentTransactions: number;
    receivedTransactions: number;
    totalSent: string;
    totalReceived: string;
  }> {
    try {
      const history = await this.getTransactionHistory(address, { fromBlock });

      const sent = history.filter(
        (tx) => tx.from.toLowerCase() === address.toLowerCase(),
      );
      const received = history.filter(
        (tx) => tx.to && tx.to.toLowerCase() === address.toLowerCase(),
      );

      const totalSent = sent.reduce(
        (acc, tx) => acc + parseFloat(tx.value),
        0,
      );
      const totalReceived = received.reduce(
        (acc, tx) => acc + parseFloat(tx.value),
        0,
      );

      return {
        totalTransactions: history.length,
        sentTransactions: sent.length,
        receivedTransactions: received.length,
        totalSent: totalSent.toString(),
        totalReceived: totalReceived.toString(),
      };
    } catch (error) {
      this.logger.error('Failed to get transaction statistics', error);
      throw error;
    }
  }

  /**
   * Get transactions by block range
   */
  async getTransactionsByBlockRange(
    fromBlock: number,
    toBlock: number,
  ): Promise<Transaction[]> {
    try {
      const provider = this.blockchainService.getProvider();
      const transactions: Transaction[] = [];

      for (let block = fromBlock; block <= toBlock; block++) {
        const blockData = await provider.getBlock(block, true);

        if (!blockData || !blockData.transactions) {
          continue;
        }

        for (const txHash of blockData.transactions) {
          const fullTx = await provider.getTransaction(txHash);

          if (!fullTx) continue;

          const receipt = await provider.getTransactionReceipt(txHash);
          const status = receipt
            ? receipt.status === 1
              ? 'confirmed'
              : 'failed'
            : 'pending';

          transactions.push({
            hash: fullTx.hash,
            from: fullTx.from,
            to: fullTx.to || '',
            value: ethers.formatEther(fullTx.value),
            blockNumber: blockData.number,
            timestamp: blockData.timestamp,
            status,
            gasUsed: receipt?.gasUsed.toString(),
            gasPrice: fullTx.gasPrice?.toString(),
          });
        }
      }

      return transactions;
    } catch (error) {
      this.logger.error('Failed to get transactions by block range', error);
      throw error;
    }
  }
}
