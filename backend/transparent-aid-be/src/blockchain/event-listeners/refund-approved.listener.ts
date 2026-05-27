import {
  Injectable,
  Logger,
  OnModuleInit,
  OnModuleDestroy,
} from '@nestjs/common';
import { BlockchainService } from '../blockchain.service';
import { ethers } from 'ethers';
import { RefundRepository } from '../../refunds/refund.repository';
import { CampaignRepository } from '../../campaigns/campaign.repository';
import { RefundStatus, Prisma } from '../../../generated/prisma/client';

interface RefundApprovedEvent {
  donor: string;
  amount: bigint;
  campaignAddress: string;
  transactionHash: string;
  blockNumber: number;
}

@Injectable()
export class RefundApprovedListener implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(RefundApprovedListener.name);
  private campaignContract!: ethers.Contract;
  private isListening = false;

  constructor(
    private readonly blockchainService: BlockchainService,
    private readonly refundRepository: RefundRepository,
    private readonly campaignRepository: CampaignRepository,
  ) {}

  async onModuleInit() {
    try {
      this.logger.log('Initializing RefundApproved listener');
      await this.startListening();
    } catch (error) {
      this.logger.error('Failed to initialize RefundApproved listener', error);
    }
  }

  async onModuleDestroy() {
    await this.stopListening();
  }

  private async startListening() {
    try {
      this.logger.log('Starting RefundApproved event listener');
      // Note: RefundApproved events will be listened on individual campaign contracts

      this.isListening = true;
      this.logger.log('RefundApproved event listener started successfully');
    } catch (error) {
      this.logger.error('Failed to start RefundApproved event listener', error);
      throw error;
    }
  }

  private async stopListening() {
    try {
      if (this.isListening && this.campaignContract) {
        this.campaignContract.removeAllListeners('RefundApproved');
        this.isListening = false;
        this.logger.log('RefundApproved event listener stopped');
      }
    } catch (error) {
      this.logger.error('Failed to stop RefundApproved event listener', error);
    }
  }

  async listenToCampaign(campaignAddress: string) {
    try {
      this.logger.log(
        `Listening to RefundApproved events for campaign ${campaignAddress}`,
      );

      const campaignABI =
        await this.blockchainService.loadABI('CampaignFactory');
      const provider = this.blockchainService.getProvider();
      this.campaignContract = new ethers.Contract(
        campaignAddress,
        campaignABI,
        provider,
      );

      this.campaignContract.on(
        'RefundApproved',
        async (donor, amount, event) => {
          await this.handleRefundApproved({
            donor,
            amount,
            campaignAddress,
            transactionHash: event.log.transactionHash,
            blockNumber: event.log.blockNumber,
          });
        },
      );

      this.logger.log(
        `Listening to RefundApproved events for campaign ${campaignAddress}`,
      );
    } catch (error) {
      this.logger.error(
        `Failed to listen to campaign ${campaignAddress}`,
        error,
      );
    }
  }

  private async handleRefundApproved(event: RefundApprovedEvent) {
    try {
      this.logger.log('RefundApproved event received', {
        donor: event.donor,
        amount: event.amount.toString(),
        campaignAddress: event.campaignAddress,
        transactionHash: event.transactionHash,
      });

      // Find refund request by transactionHash
      const refund = await this.refundRepository.findByTransactionHash(
        event.transactionHash,
      );
      if (!refund) {
        this.logger.warn('Refund not found for transaction hash', {
          transactionHash: event.transactionHash,
        });
        return;
      }

      // Check if already processed
      if (refund.status === RefundStatus.COMPLETED) {
        this.logger.log('Refund already completed, skipping', {
          refundId: refund.id,
        });
        return;
      }

      // Update refund status to COMPLETED (approved on blockchain means completed)
      await this.refundRepository.update(refund.id, {
        status: RefundStatus.COMPLETED,
      });

      // Update campaign currentAmount (subtract refunded amount)
      const campaign = await this.campaignRepository.findById(
        refund.donationId,
      );
      if (campaign) {
        const amountInEther = Number(ethers.formatEther(event.amount));
        const currentAmount = Number(campaign.currentAmount) - amountInEther;
        await this.campaignRepository.update(campaign.id, {
          currentAmount: currentAmount,
        });
      }

      this.logger.log('RefundApproved event processed successfully', {
        refundId: refund.id,
        transactionHash: event.transactionHash,
      });
    } catch (error) {
      this.logger.error('Failed to handle RefundApproved event', error);
      // TODO: Implement retry logic with exponential backoff
    }
  }
}
