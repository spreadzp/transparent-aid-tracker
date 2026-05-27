import { Injectable, Logger } from '@nestjs/common';
import { ethers } from 'ethers';
import { BlockchainService } from './blockchain.service';

export interface TransactionParams {
  to: string;
  value?: string;
  data?: string;
  gasLimit?: number;
}

export interface TransactionResult {
  hash: string;
  from: string;
  to: string;
  value: string;
  gasUsed: string;
  status: number;
}

export interface TransactionStatus {
  hash: string;
  status: 'pending' | 'confirmed' | 'failed';
  confirmations: number;
  blockNumber?: number;
  timestamp?: number;
}

@Injectable()
export class TransactionService {
  private readonly logger = new Logger(TransactionService.name);
  private pendingTransactions = new Map<string, Promise<any>>();

  constructor(private blockchainService: BlockchainService) { }

  /**
   * Send a transaction to the blockchain
   */
  async sendTransaction(params: TransactionParams): Promise<TransactionResult> {
    try {
      this.logger.log('Sending transaction', { to: params.to });

      const signer = this.blockchainService.getSigner();

      const tx = await signer.sendTransaction({
        to: params.to,
        value: params.value ? ethers.parseEther(params.value) : 0n,
        data: params.data || '0x',
        gasLimit: params.gasLimit,
      });

      this.logger.log('Transaction submitted', { hash: tx.hash });

      // Store pending transaction promise
      const receiptPromise = tx.wait();
      this.pendingTransactions.set(tx.hash, receiptPromise);

      const receipt = await receiptPromise;

      if (!receipt) {
        throw new Error('Transaction receipt not found');
      }

      this.logger.log('Transaction confirmed', {
        hash: receipt.hash,
        status: receipt.status,
      });

      // Remove from pending transactions
      this.pendingTransactions.delete(tx.hash);

      return {
        hash: receipt.hash,
        from: receipt.from,
        to: receipt.to || '',
        value: '0', // TransactionReceipt doesn't have value, get from tx if needed
        gasUsed: receipt.gasUsed.toString(),
        status: receipt.status || 0,
      };
    } catch (error) {
      this.logger.error('Failed to send transaction', error);
      throw error;
    }
  }

  /**
   * Get transaction status by hash
   */
  async getTransactionStatus(txHash: string): Promise<TransactionStatus> {
    try {
      const provider = this.blockchainService.getProvider();
      const tx = await provider.getTransaction(txHash);

      if (!tx) {
        throw new Error('Transaction not found');
      }

      const receipt = await provider.getTransactionReceipt(txHash);

      if (!receipt) {
        return {
          hash: txHash,
          status: 'pending',
          confirmations: 0,
        };
      }

      const block = await provider.getBlock(receipt.blockNumber);

      return {
        hash: txHash,
        status: receipt.status === 1 ? 'confirmed' : 'failed',
        confirmations: 0,
        blockNumber: receipt.blockNumber,
        timestamp: block?.timestamp,
      };
    } catch (error) {
      this.logger.error('Failed to get transaction status', error);
      throw error;
    }
  }

  /**
   * Wait for transaction confirmation
   */
  async waitForTransaction(
    txHash: string,
    confirmations: number = 1,
  ): Promise<TransactionStatus> {
    try {
      const provider = this.blockchainService.getProvider();
      const receipt = await provider.waitForTransaction(txHash, confirmations);

      if (!receipt) {
        throw new Error('Transaction receipt not found');
      }

      const block = await provider.getBlock(receipt.blockNumber);

      return {
        hash: txHash,
        status: receipt.status === 1 ? 'confirmed' : 'failed',
        confirmations: 0,
        blockNumber: receipt.blockNumber,
        timestamp: block?.timestamp,
      };
    } catch (error) {
      this.logger.error('Failed to wait for transaction', error);
      throw error;
    }
  }

  /**
   * Estimate gas for a transaction
   */
  async estimateGas(params: TransactionParams): Promise<string> {
    try {
      const signer = this.blockchainService.getSigner();

      const gasEstimate = await signer.estimateGas({
        to: params.to,
        value: params.value ? ethers.parseEther(params.value) : 0n,
        data: params.data || '0x',
      });

      return gasEstimate.toString();
    } catch (error) {
      this.logger.error('Failed to estimate gas', error);
      throw error;
    }
  }

  /**
   * Get current gas price
   */
  async getGasPrice(): Promise<string> {
    try {
      const provider = this.blockchainService.getProvider();
      const feeData = await provider.getFeeData();

      if (!feeData.gasPrice) {
        throw new Error('Gas price not available');
      }

      return feeData.gasPrice.toString();
    } catch (error) {
      this.logger.error('Failed to get gas price', error);
      throw error;
    }
  }

  /**
   * Cancel a pending transaction
   */
  async cancelTransaction(txHash: string): Promise<string> {
    try {
      this.logger.log('Cancelling transaction', { hash: txHash });

      const tx = await this.getTransactionStatus(txHash);

      if (tx.status !== 'pending') {
        throw new Error('Transaction is not pending');
      }

      const signer = this.blockchainService.getSigner();
      const nonce = await signer.getNonce();

      const cancelTx = await signer.sendTransaction({
        to: await signer.getAddress(),
        value: 0n,
        nonce,
        gasPrice: BigInt(await this.getGasPrice()) * 2n, // Higher gas price to replace
      });

      await cancelTx.wait();

      this.logger.log('Transaction cancelled', { hash: cancelTx.hash });

      return cancelTx.hash;
    } catch (error) {
      this.logger.error('Failed to cancel transaction', error);
      throw error;
    }
  }

  /**
   * Get all pending transactions
   */
  getPendingTransactions(): string[] {
    return Array.from(this.pendingTransactions.keys());
  }

  /**
   * Check if transaction is pending
   */
  isTransactionPending(txHash: string): boolean {
    return this.pendingTransactions.has(txHash);
  }
}
