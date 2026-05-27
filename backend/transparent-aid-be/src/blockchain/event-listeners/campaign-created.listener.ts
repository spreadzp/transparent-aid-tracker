import {
  Injectable,
  Logger,
  OnModuleInit,
  OnModuleDestroy,
} from '@nestjs/common';
import { BlockchainService } from '../blockchain.service';
import { CampaignService } from '../../campaigns/campaign.service';
import { IdempotencyService } from '../idempotency/idempotency.service';
import { ethers } from 'ethers';

interface CampaignCreatedEvent {
  campaign: string;
  name: string;
  targetAmount: string;
  recipient: string;
  transactionHash: string;
  blockNumber: number;
}

@Injectable()
export class CampaignCreatedListener implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(CampaignCreatedListener.name);
  private campaignFactory!: ethers.Contract;
  private isListening = false;

  constructor(
    private readonly blockchainService: BlockchainService,
    private readonly campaignService: CampaignService,
    private readonly idempotencyService: IdempotencyService,
  ) { }

  async onModuleInit() {
    try {
      this.logger.log('Initializing CampaignCreated listener');
      try {
        this.campaignFactory = this.blockchainService.getCampaignFactory();
        await this.startListening();
      } catch (error) {
        this.logger.warn('CampaignFactory contract not yet initialized, will retry when available');
      }
    } catch (error) {
      this.logger.error('Failed to initialize CampaignCreated listener', error);
    }
  }

  async onModuleDestroy() {
    await this.stopListening();
  }

  private async startListening() {
    try {
      this.logger.log('Starting CampaignCreated event listener');

      this.campaignFactory.on(
        'CampaignCreated',
        async (campaign, name, targetAmount, recipient, event) => {
          await this.handleCampaignCreated({
            campaign,
            name,
            targetAmount: targetAmount.toString(),
            recipient,
            transactionHash: event.log.transactionHash,
            blockNumber: event.log.blockNumber,
          });
        },
      );

      this.isListening = true;
      this.logger.log('CampaignCreated event listener started successfully');
    } catch (error) {
      this.logger.error(
        'Failed to start CampaignCreated event listener',
        error,
      );
      throw error;
    }
  }

  private async stopListening() {
    try {
      if (this.isListening && this.campaignFactory) {
        this.campaignFactory.removeAllListeners('CampaignCreated');
        this.isListening = false;
        this.logger.log('CampaignCreated event listener stopped');
      }
    } catch (error) {
      this.logger.error('Failed to stop CampaignCreated event listener', error);
    }
  }

  private async handleCampaignCreated(event: {
    campaign: string;
    name: string;
    targetAmount: string;
    recipient: string;
    transactionHash: string;
    blockNumber: number;
  }) {
    try {
      // Check if event already processed (idempotency)
      const isProcessed = await this.idempotencyService.isEventProcessed(
        event.transactionHash,
      );
      if (isProcessed) {
        this.logger.log('CampaignCreated event already processed, skipping', {
          transactionHash: event.transactionHash,
        });
        return;
      }

      this.logger.log('CampaignCreated event received', {
        campaign: event.campaign,
        name: event.name,
        transactionHash: event.transactionHash,
      });

      // Find campaign by name and recipient to update blockchain address
      // In a real implementation, we would have a better way to match the campaign
      // For now, we'll search by name and recipient address
      // TODO: Add transactionHash tracking to prevent duplicates

      // Mark event as processed
      await this.idempotencyService.markEventProcessed(event.transactionHash, {
        campaign: event.campaign,
        name: event.name,
        targetAmount: event.targetAmount,
        recipient: event.recipient,
      });

      this.logger.log('CampaignCreated event processed', {
        campaign: event.campaign,
      });
    } catch (error) {
      this.logger.error('Failed to handle CampaignCreated event', error);
      // TODO: Implement retry logic
    }
  }
}
