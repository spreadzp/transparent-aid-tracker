import { Injectable, Logger } from '@nestjs/common';
import { BlockchainService } from '../blockchain.service';
import { IdempotencyService } from '../idempotency/idempotency.service';
import { ethers } from 'ethers';

interface ReplayOptions {
  contractAddress: string;
  eventName: string;
  fromBlock?: number;
  toBlock?: number;
}

@Injectable()
export class EventReplayService {
  private readonly logger = new Logger(EventReplayService.name);

  constructor(
    private readonly blockchainService: BlockchainService,
    private readonly idempotencyService: IdempotencyService,
  ) {}

  async replayEvents(options: ReplayOptions): Promise<number> {
    try {
      this.logger.log('Starting event replay', options);

      const {
        contractAddress,
        eventName,
        fromBlock = 0,
        toBlock = 'latest',
      } = options;

      const contractABI =
        await this.blockchainService.loadABI('CampaignFactory');
      const provider = this.blockchainService.getProvider();
      const contract = new ethers.Contract(
        contractAddress,
        contractABI,
        provider,
      );

      const filter = contract.filters[eventName]();

      if (!filter) {
        throw new Error(`Event ${eventName} not found in contract`);
      }

      // Query past events
      const events = await contract.queryFilter(filter, fromBlock, toBlock);

      this.logger.log(`Found ${events.length} events to replay`);

      let processedCount = 0;
      for (const event of events) {
        const transactionHash = event.transactionHash;

        // Check if already processed (idempotency)
        const isProcessed =
          await this.idempotencyService.isEventProcessed(transactionHash);
        if (isProcessed) {
          this.logger.log(`Event already processed, skipping`, {
            transactionHash,
          });
          continue;
        }

        // Process event (this would call the appropriate handler)
        await this.processEvent(event, eventName);

        // Mark as processed
        await this.idempotencyService.markEventProcessed(transactionHash, {
          eventName,
          blockNumber: event.blockNumber,
          transactionIndex: event.index,
        });

        processedCount++;
      }

      this.logger.log(
        `Event replay completed. Processed ${processedCount} events`,
      );
      return processedCount;
    } catch (error) {
      this.logger.error('Failed to replay events', error);
      throw error;
    }
  }

  async replayCampaignCreatedEvents(
    fromBlock?: number,
    toBlock?: number,
  ): Promise<number> {
    const deploymentInfo = this.blockchainService.getDeploymentInfo();
    return this.replayEvents({
      contractAddress: deploymentInfo.contracts.campaignFactory.proxy,
      eventName: 'CampaignCreated',
      fromBlock,
      toBlock,
    });
  }

  async replayVoucherMintedEvents(
    fromBlock?: number,
    toBlock?: number,
  ): Promise<number> {
    const deploymentInfo = this.blockchainService.getDeploymentInfo();
    return this.replayEvents({
      contractAddress: deploymentInfo.contracts.nftVoucher.proxy,
      eventName: 'VoucherMinted',
      fromBlock,
      toBlock,
    });
  }

  private async processEvent(event: any, eventName: string): Promise<void> {
    // This would delegate to the appropriate event handler
    // For now, we'll just log the event
    this.logger.log(`Processing replayed event: ${eventName}`, {
      transactionHash: event.transactionHash,
      blockNumber: event.blockNumber,
    });

    // TODO: Delegate to appropriate event handler based on eventName
    // Example: if (eventName === 'CampaignCreated') { await campaignCreatedListener.handleCampaignCreated(...); }
  }

  async getLastProcessedBlock(
    contractAddress: string,
    eventName: string,
  ): Promise<number | null> {
    try {
      // This would query the database or cache to find the last processed block
      // For now, return null (meaning start from genesis)
      return null;
    } catch (error) {
      this.logger.error('Failed to get last processed block', error);
      return null;
    }
  }
}
