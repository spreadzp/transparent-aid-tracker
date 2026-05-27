import {
  Injectable,
  Logger,
  OnModuleInit,
  OnModuleDestroy,
} from '@nestjs/common';
import { BlockchainService } from '../blockchain.service';
import { ethers } from 'ethers';

interface VoucherMintedEvent {
  to: string;
  tokenId: bigint;
  donationAmount: string;
  transactionHash: string;
  blockNumber: number;
}

@Injectable()
export class VoucherMintedListener implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(VoucherMintedListener.name);
  private nftVoucher!: ethers.Contract;
  private isListening = false;

  constructor(private readonly blockchainService: BlockchainService) { }

  async onModuleInit() {
    try {
      this.logger.log('Initializing VoucherMinted listener');
      try {
        this.nftVoucher = this.blockchainService.getNFTVoucher();
        await this.startListening();
      } catch (error) {
        this.logger.warn('NFTVoucher contract not yet initialized, will retry when available');
      }
    } catch (error) {
      this.logger.error('Failed to initialize VoucherMinted listener', error);
    }
  }

  async onModuleDestroy() {
    await this.stopListening();
  }

  private async startListening() {
    try {
      this.logger.log('Starting VoucherMinted event listener');

      this.nftVoucher.on(
        'VoucherMinted',
        async (to, tokenId, donationAmount, event) => {
          await this.handleVoucherMinted({
            to,
            tokenId,
            donationAmount: donationAmount.toString(),
            transactionHash: event.log.transactionHash,
            blockNumber: event.log.blockNumber,
          });
        },
      );

      this.isListening = true;
      this.logger.log('VoucherMinted event listener started successfully');
    } catch (error) {
      this.logger.error('Failed to start VoucherMinted event listener', error);
      throw error;
    }
  }

  private async stopListening() {
    try {
      if (this.isListening && this.nftVoucher) {
        this.nftVoucher.removeAllListeners('VoucherMinted');
        this.isListening = false;
        this.logger.log('VoucherMinted event listener stopped');
      }
    } catch (error) {
      this.logger.error('Failed to stop VoucherMinted event listener', error);
    }
  }

  private async handleVoucherMinted(event: VoucherMintedEvent) {
    try {
      this.logger.log('VoucherMinted event received', {
        to: event.to,
        tokenId: event.tokenId.toString(),
        donationAmount: event.donationAmount,
        transactionHash: event.transactionHash,
      });

      // TODO: Sync with database
      // 1. Save NFT information to database (NFTVoucher table)
      // 2. Link with Donation record (by donationAmount and address)
      // 3. Handle duplicate events by transactionHash
      // 4. Implement retry logic for failed syncs

      this.logger.log('VoucherMinted event processed', {
        tokenId: event.tokenId.toString(),
      });
    } catch (error) {
      this.logger.error('Failed to handle VoucherMinted event', error);
      // TODO: Implement retry logic
    }
  }
}
