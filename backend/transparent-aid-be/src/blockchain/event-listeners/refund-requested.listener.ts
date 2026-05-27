import {
  Injectable,
  Logger,
  OnModuleInit,
  OnModuleDestroy,
} from '@nestjs/common';
import { BlockchainService } from '../blockchain.service';
import { ethers } from 'ethers';
import { DonationRepository } from '../../donations/donation.repository';
import { CampaignRepository } from '../../campaigns/campaign.repository';
import { RefundRepository } from '../../refunds/refund.repository';
import { RefundStatus, Prisma } from '../../../generated/prisma/client';

interface RefundRequestedEvent {
  donor: string;
  campaignAddress: string;
  transactionHash: string;
  blockNumber: number;
}

@Injectable()
export class RefundRequestedListener implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(RefundRequestedListener.name);
  private campaignContract!: ethers.Contract;
  private isListening = false;

  constructor(
    private readonly blockchainService: BlockchainService,
    private readonly donationRepository: DonationRepository,
    private readonly campaignRepository: CampaignRepository,
    private readonly refundRepository: RefundRepository,
  ) {}

  async onModuleInit() {
    try {
      this.logger.log('Initializing RefundRequested listener');
      await this.startListening();
    } catch (error) {
      this.logger.error('Failed to initialize RefundRequested listener', error);
    }
  }

  async onModuleDestroy() {
    await this.stopListening();
  }

  private async startListening() {
    try {
      this.logger.log('Starting RefundRequested event listener');
      // Note: RefundRequested events will be listened on individual campaign contracts

      this.isListening = true;
      this.logger.log('RefundRequested event listener started successfully');
    } catch (error) {
      this.logger.error(
        'Failed to start RefundRequested event listener',
        error,
      );
      throw error;
    }
  }

  private async stopListening() {
    try {
      if (this.isListening && this.campaignContract) {
        this.campaignContract.removeAllListeners('RefundRequested');
        this.isListening = false;
        this.logger.log('RefundRequested event listener stopped');
      }
    } catch (error) {
      this.logger.error('Failed to stop RefundRequested event listener', error);
    }
  }

  async listenToCampaign(campaignAddress: string) {
    try {
      this.logger.log(
        `Listening to RefundRequested events for campaign ${campaignAddress}`,
      );

      const campaignABI =
        await this.blockchainService.loadABI('CampaignFactory');
      const provider = this.blockchainService.getProvider();
      this.campaignContract = new ethers.Contract(
        campaignAddress,
        campaignABI,
        provider,
      );

      this.campaignContract.on('RefundRequested', async (donor, event) => {
        await this.handleRefundRequested({
          donor,
          campaignAddress,
          transactionHash: event.log.transactionHash,
          blockNumber: event.log.blockNumber,
        });
      });

      this.logger.log(
        `Listening to RefundRequested events for campaign ${campaignAddress}`,
      );
    } catch (error) {
      this.logger.error(
        `Failed to listen to campaign ${campaignAddress}`,
        error,
      );
    }
  }

  private async handleRefundRequested(event: RefundRequestedEvent) {
    try {
      this.logger.log('RefundRequested event received', {
        donor: event.donor,
        campaignAddress: event.campaignAddress,
        transactionHash: event.transactionHash,
      });

      // Check for duplicate event by transactionHash
      const existingRefund = await this.refundRepository.findByTransactionHash(
        event.transactionHash,
      );
      if (existingRefund) {
        this.logger.log('Duplicate refund event, skipping', {
          transactionHash: event.transactionHash,
        });
        return;
      }

      // Find campaign by blockchainAddress
      const campaign = await this.campaignRepository.findByBlockchainAddress(
        event.campaignAddress,
      );
      if (!campaign) {
        this.logger.warn('Campaign not found for blockchain address', {
          campaignAddress: event.campaignAddress,
        });
        return;
      }

      // Find donation by donor and campaign
      const user = await this.findOrCreateUser(event.donor);
      if (!user) {
        this.logger.warn('Failed to find or create user', {
          donor: event.donor,
        });
        return;
      }

      const donations = await this.donationRepository.findByDonorAndCampaign(
        user.id,
        campaign.id,
      );
      if (!donations || donations.length === 0) {
        this.logger.warn('Donation not found for user and campaign', {
          userId: user.id,
          campaignId: campaign.id,
        });
        return;
      }

      const donation = donations[0]; // Take the most recent donation

      // Create refund request record
      const refund = await this.refundRepository.create({
        donationId: donation.id,
        amount: donation.amount,
        status: RefundStatus.PENDING,
        transactionHash: event.transactionHash,
        blockNumber: BigInt(event.blockNumber),
        blockTimestamp: new Date(),
      });

      this.logger.log('RefundRequested event processed successfully', {
        refundId: refund.id,
        transactionHash: event.transactionHash,
      });
    } catch (error) {
      this.logger.error('Failed to handle RefundRequested event', error);
      // TODO: Implement retry logic with exponential backoff
    }
  }

  private async findOrCreateUser(walletAddress: string): Promise<any> {
    // TODO: Implement user lookup/creation by wallet address
    // For now, return null to skip processing
    return null;
  }
}
