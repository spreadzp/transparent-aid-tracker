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
import {
  DonationStatus,
  DonationCurrency,
  Prisma,
} from '../../../generated/prisma/client';

interface DonationReceivedEvent {
  donor: string;
  amount: bigint;
  campaignAddress: string;
  transactionHash: string;
  blockNumber: number;
}

@Injectable()
export class DonationReceivedListener implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(DonationReceivedListener.name);
  private campaignContract!: ethers.Contract;
  private isListening = false;

  constructor(
    private readonly blockchainService: BlockchainService,
    private readonly donationRepository: DonationRepository,
    private readonly campaignRepository: CampaignRepository,
  ) {}

  async onModuleInit() {
    try {
      this.logger.log('Initializing DonationReceived listener');
      // Campaign contract will be obtained per campaign
      await this.startListening();
    } catch (error) {
      this.logger.error(
        'Failed to initialize DonationReceived listener',
        error,
      );
    }
  }

  async onModuleDestroy() {
    await this.stopListening();
  }

  private async startListening() {
    try {
      this.logger.log('Starting DonationReceived event listener');
      // Note: DonationReceived events will be listened on individual campaign contracts
      // This will be implemented when we have campaign contract addresses

      this.isListening = true;
      this.logger.log('DonationReceived event listener started successfully');
    } catch (error) {
      this.logger.error(
        'Failed to start DonationReceived event listener',
        error,
      );
      throw error;
    }
  }

  private async stopListening() {
    try {
      if (this.isListening && this.campaignContract) {
        this.campaignContract.removeAllListeners('DonationReceived');
        this.isListening = false;
        this.logger.log('DonationReceived event listener stopped');
      }
    } catch (error) {
      this.logger.error(
        'Failed to stop DonationReceived event listener',
        error,
      );
    }
  }

  async listenToCampaign(campaignAddress: string) {
    try {
      this.logger.log(
        `Listening to DonationReceived events for campaign ${campaignAddress}`,
      );

      // Create contract instance for specific campaign
      const campaignABI =
        await this.blockchainService.loadABI('CampaignFactory');
      const provider = this.blockchainService.getProvider();
      this.campaignContract = new ethers.Contract(
        campaignAddress,
        campaignABI,
        provider,
      );

      this.campaignContract.on(
        'DonationReceived',
        async (donor, amount, event) => {
          await this.handleDonationReceived({
            donor,
            amount,
            campaignAddress,
            transactionHash: event.log.transactionHash,
            blockNumber: event.log.blockNumber,
          });
        },
      );

      this.logger.log(
        `Listening to DonationReceived events for campaign ${campaignAddress}`,
      );
    } catch (error) {
      this.logger.error(
        `Failed to listen to campaign ${campaignAddress}`,
        error,
      );
    }
  }

  private async handleDonationReceived(event: DonationReceivedEvent) {
    try {
      this.logger.log('DonationReceived event received', {
        donor: event.donor,
        amount: event.amount.toString(),
        campaignAddress: event.campaignAddress,
        transactionHash: event.transactionHash,
      });

      // Check for duplicate event by transactionHash
      const existingDonation =
        await this.donationRepository.findByTransactionHash(
          event.transactionHash,
        );
      if (existingDonation) {
        this.logger.log('Duplicate donation event, skipping', {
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

      // Find or create user by wallet address
      const user = await this.findOrCreateUser(event.donor);
      if (!user) {
        this.logger.warn('Failed to find or create user', {
          donor: event.donor,
        });
        return;
      }

      // Create donation record
      const amountInEther = Number(ethers.formatEther(event.amount));
      const donation = await this.donationRepository.create({
        donorId: user.id,
        campaignId: campaign.id,
        amount: amountInEther,
        currency: DonationCurrency.USDT,
        status: DonationStatus.CONFIRMED,
        transactionHash: event.transactionHash,
        blockNumber: BigInt(event.blockNumber),
        blockTimestamp: new Date(),
        gasUsed: null,
      });

      // Update campaign currentAmount
      const currentAmount = Number(campaign.currentAmount) + amountInEther;
      await this.campaignRepository.update(campaign.id, {
        currentAmount: currentAmount,
      });

      this.logger.log('DonationReceived event processed successfully', {
        donationId: donation.id,
        transactionHash: event.transactionHash,
      });
    } catch (error) {
      this.logger.error('Failed to handle DonationReceived event', error);
      // TODO: Implement retry logic with exponential backoff
    }
  }

  private async findOrCreateUser(walletAddress: string): Promise<any> {
    // TODO: Implement user lookup/creation by wallet address
    // For now, return null to skip processing
    return null;
  }
}
