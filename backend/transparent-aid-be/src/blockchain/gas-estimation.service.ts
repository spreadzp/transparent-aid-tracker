import { Injectable, Logger } from '@nestjs/common';
import { ethers } from 'ethers';
import { BlockchainService } from './blockchain.service';

export interface GasEstimate {
  gasLimit: string;
  gasPrice?: string;
  maxFeePerGas?: string;
  maxPriorityFeePerGas?: string;
  estimatedCost: string;
}

export interface FeeData {
  gasPrice: string;
  maxFeePerGas: string;
  maxPriorityFeePerGas: string;
}

@Injectable()
export class GasEstimationService {
  private readonly logger = new Logger(GasEstimationService.name);

  constructor(private blockchainService: BlockchainService) {}

  /**
   * Estimate gas for a transaction
   */
  async estimateGasForTransaction(params: {
    to: string;
    value?: string;
    data?: string;
  }): Promise<string> {
    try {
      const signer = this.blockchainService.getSigner();

      const gasEstimate = await signer.estimateGas({
        to: params.to,
        value: params.value ? ethers.parseEther(params.value) : 0n,
        data: params.data || '0x',
      });

      return gasEstimate.toString();
    } catch (error) {
      this.logger.error('Failed to estimate gas for transaction', error);
      throw error;
    }
  }

  /**
   * Estimate gas for a contract call
   */
  async estimateGasForContractCall(
    contract: ethers.Contract,
    method: string,
    args: any[] = [],
  ): Promise<string> {
    try {
      const gasEstimate = await contract[method].estimateGas(...args);
      return gasEstimate.toString();
    } catch (error) {
      this.logger.error(`Failed to estimate gas for ${method}`, error);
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
   * Get EIP-1559 fee data
   */
  async getFeeData(): Promise<FeeData> {
    try {
      const provider = this.blockchainService.getProvider();
      const feeData = await provider.getFeeData();

      if (!feeData.gasPrice) {
        throw new Error('Gas price not available');
      }

      return {
        gasPrice: feeData.gasPrice.toString(),
        maxFeePerGas: feeData.maxFeePerGas?.toString() || '0',
        maxPriorityFeePerGas: feeData.maxPriorityFeePerGas?.toString() || '0',
      };
    } catch (error) {
      this.logger.error('Failed to get fee data', error);
      throw error;
    }
  }

  /**
   * Estimate max fee per gas (EIP-1559)
   */
  async estimateMaxFeePerGas(): Promise<string> {
    try {
      const provider = this.blockchainService.getProvider();
      const feeData = await provider.getFeeData();

      if (!feeData.maxFeePerGas) {
        // Fallback to gas price if EIP-1559 not supported
        return feeData.gasPrice?.toString() || '0';
      }

      return feeData.maxFeePerGas.toString();
    } catch (error) {
      this.logger.error('Failed to estimate max fee per gas', error);
      throw error;
    }
  }

  /**
   * Estimate max priority fee per gas (EIP-1559)
   */
  async estimateMaxPriorityFeePerGas(): Promise<string> {
    try {
      const provider = this.blockchainService.getProvider();
      const feeData = await provider.getFeeData();

      if (!feeData.maxPriorityFeePerGas) {
        // Fallback to 0 if EIP-1559 not supported
        return '0';
      }

      return feeData.maxPriorityFeePerGas.toString();
    } catch (error) {
      this.logger.error('Failed to estimate max priority fee per gas', error);
      throw error;
    }
  }

  /**
   * Get complete gas estimate with cost calculation
   */
  async getGasEstimate(params: {
    to: string;
    value?: string;
    data?: string;
  }): Promise<GasEstimate> {
    try {
      const gasLimit = await this.estimateGasForTransaction(params);
      const feeData = await this.getFeeData();

      const gasLimitBig = BigInt(gasLimit);
      const gasPriceBig = BigInt(feeData.gasPrice);
      const estimatedCost = gasLimitBig * gasPriceBig;

      return {
        gasLimit,
        gasPrice: feeData.gasPrice,
        maxFeePerGas: feeData.maxFeePerGas,
        maxPriorityFeePerGas: feeData.maxPriorityFeePerGas,
        estimatedCost: estimatedCost.toString(),
      };
    } catch (error) {
      this.logger.error('Failed to get gas estimate', error);
      throw error;
    }
  }

  /**
   * Optimize gas price for faster confirmation
   */
  async optimizeGasPrice(multiplier: number = 1.1): Promise<string> {
    try {
      const gasPrice = await this.getGasPrice();
      const gasPriceBig = BigInt(gasPrice);
      const optimizedGasPrice = (gasPriceBig * BigInt(Math.floor(multiplier * 100))) / 100n;

      return optimizedGasPrice.toString();
    } catch (error) {
      this.logger.error('Failed to optimize gas price', error);
      throw error;
    }
  }

  /**
   * Get historical gas prices (last N blocks)
   */
  async getHistoricalGasPrices(blockCount: number = 10): Promise<string[]> {
    try {
      const provider = this.blockchainService.getProvider();
      const latestBlock = await provider.getBlockNumber();
      const gasPrices: string[] = [];

      for (let i = 0; i < blockCount; i++) {
        const block = await provider.getBlock(latestBlock - i);
        if (block && block.baseFeePerGas) {
          gasPrices.push(block.baseFeePerGas.toString());
        }
      }

      return gasPrices;
    } catch (error) {
      this.logger.error('Failed to get historical gas prices', error);
      throw error;
    }
  }

  /**
   * Calculate average gas price from historical data
   */
  async getAverageGasPrice(blockCount: number = 10): Promise<string> {
    try {
      const gasPrices = await this.getHistoricalGasPrices(blockCount);

      if (gasPrices.length === 0) {
        return await this.getGasPrice();
      }

      const sum = gasPrices.reduce((acc, price) => acc + BigInt(price), 0n);
      const average = sum / BigInt(gasPrices.length);

      return average.toString();
    } catch (error) {
      this.logger.error('Failed to get average gas price', error);
      throw error;
    }
  }
}
