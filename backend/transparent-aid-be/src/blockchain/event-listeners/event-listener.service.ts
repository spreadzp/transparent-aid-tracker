import {
  Injectable,
  Logger,
  OnModuleInit,
  OnModuleDestroy,
} from '@nestjs/common';
import { BlockchainService } from '../blockchain.service';
import { ethers } from 'ethers';

export interface EventProcessor {
  processEvent(event: any): Promise<void>;
}

export interface EventListenerConfig {
  contract: ethers.Contract;
  eventName: string;
  processor: EventProcessor;
}

@Injectable()
export class EventListenerService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(EventListenerService.name);
  private listeners: Map<string, ethers.Contract> = new Map();
  private eventProcessors: Map<string, EventProcessor> = new Map();
  private isListening = false;

  constructor(private readonly blockchainService: BlockchainService) { }

  async onModuleInit() {
    try {
      this.logger.log('Initializing Event Listener Service');
      await this.startListening();
    } catch (error) {
      this.logger.error('Failed to initialize Event Listener Service', error);
    }
  }

  async onModuleDestroy() {
    await this.stopListening();
  }

  registerListener(config: EventListenerConfig) {
    const key = `${config.contract.target}-${config.eventName}`;

    this.listeners.set(key, config.contract);
    this.eventProcessors.set(key, config.processor);

    this.logger.log(`Registered listener for ${config.eventName}`, { key });
  }

  private async startListening() {
    try {
      this.logger.log('Starting event listeners');

      // Check if contracts are initialized before trying to get them
      try {
        const campaignFactory = this.blockchainService.getCampaignFactory();
        this.logger.log('CampaignFactory contract is available');
      } catch (error) {
        this.logger.warn('CampaignFactory contract not yet initialized, will retry later');
      }

      try {
        const nftVoucher = this.blockchainService.getNFTVoucher();
        this.logger.log('NFTVoucher contract is available');
      } catch (error) {
        this.logger.warn('NFTVoucher contract not yet initialized, will retry later');
      }

      this.isListening = true;
      this.logger.log('Event listeners started successfully');
    } catch (error) {
      this.logger.error('Failed to start event listeners', error);
      throw error;
    }
  }

  private async stopListening() {
    try {
      if (this.isListening) {
        this.listeners.forEach((contract, key) => {
          contract.removeAllListeners();
          this.logger.log(`Stopped listener for ${key}`);
        });

        this.listeners.clear();
        this.eventProcessors.clear();
        this.isListening = false;

        this.logger.log('All event listeners stopped');
      }
    } catch (error) {
      this.logger.error('Failed to stop event listeners', error);
    }
  }

  getListenerStatus(): Record<string, boolean> {
    const status: Record<string, boolean> = {};
    this.listeners.forEach((_, key) => {
      status[key] = true;
    });
    return status;
  }

  isListeningTo(eventName: string): boolean {
    return Array.from(this.listeners.keys()).some((key) =>
      key.includes(eventName),
    );
  }

  /**
   * Listen to events from a specific contract
   */
  async listenToContractEvents(
    contract: ethers.Contract,
    eventName: string,
    processor: EventProcessor,
    fromBlock?: number,
  ) {
    try {
      const provider = this.blockchainService.getProvider();
      const contractAddress = contract.target as string;
      const key = `${contractAddress}-${eventName}`;

      this.logger.log(`Setting up listener for ${eventName}`, {
        contract: contractAddress,
        fromBlock,
      });

      // Register the listener
      this.registerListener({
        contract,
        eventName,
        processor,
      });

      // Listen to new events
      contract.on(eventName, async (...args) => {
        try {
          const event = args[args.length - 1]; // Last arg is the event object
          this.logger.log(`Received ${eventName} event`, {
            txHash: event.transactionHash,
            blockNumber: event.blockNumber,
          });

          await processor.processEvent(event);
        } catch (error) {
          this.logger.error(`Failed to process ${eventName} event`, error);
        }
      });

      // If fromBlock is specified, fetch historical events
      if (fromBlock !== undefined) {
        await this.fetchHistoricalEvents(
          contract,
          eventName,
          processor,
          fromBlock,
        );
      }

      this.logger.log(`Listener for ${eventName} set up successfully`);
    } catch (error) {
      this.logger.error(`Failed to set up listener for ${eventName}`, error);
      throw error;
    }
  }

  /**
   * Fetch historical events from a contract
   */
  private async fetchHistoricalEvents(
    contract: ethers.Contract,
    eventName: string,
    processor: EventProcessor,
    fromBlock: number,
  ) {
    try {
      const provider = this.blockchainService.getProvider();
      const latestBlock = await provider.getBlockNumber();

      this.logger.log(`Fetching historical ${eventName} events`, {
        fromBlock,
        toBlock: latestBlock,
      });

      const filter = contract.filters[eventName]();
      const events = await contract.queryFilter(filter, fromBlock, latestBlock);

      this.logger.log(`Found ${events.length} historical ${eventName} events`);

      for (const event of events) {
        try {
          await processor.processEvent(event);
        } catch (error) {
          this.logger.error(`Failed to process historical ${eventName} event`, error);
        }
      }
    } catch (error) {
      this.logger.error(`Failed to fetch historical ${eventName} events`, error);
      throw error;
    }
  }

  /**
   * Get events by transaction hash
   */
  async getEventsByTxHash(txHash: string): Promise<any[]> {
    try {
      const provider = this.blockchainService.getProvider();
      const receipt = await provider.getTransactionReceipt(txHash);

      if (!receipt) {
        throw new Error('Transaction receipt not found');
      }

      const events: any[] = [];

      for (const log of receipt.logs) {
        try {
          const campaignFactory = this.blockchainService.getCampaignFactory();
          const parsed = campaignFactory.interface.parseLog(log);
          if (parsed) {
            events.push({
              name: parsed.name,
              args: parsed.args,
              blockNumber: log.blockNumber,
              transactionHash: log.transactionHash,
            });
          }
        } catch {
          // Try with NFTVoucher
          try {
            const nftVoucher = this.blockchainService.getNFTVoucher();
            const parsed = nftVoucher.interface.parseLog(log);
            if (parsed) {
              events.push({
                name: parsed.name,
                args: parsed.args,
                blockNumber: log.blockNumber,
                transactionHash: log.transactionHash,
              });
            }
          } catch {
            // Not a known contract event
          }
        }
      }

      return events;
    } catch (error) {
      this.logger.error('Failed to get events by transaction hash', error);
      throw error;
    }
  }

  /**
   * Get events by block range
   */
  async getEventsByBlockRange(
    contract: ethers.Contract,
    eventName: string,
    fromBlock: number,
    toBlock: number,
  ): Promise<any[]> {
    try {
      const filter = contract.filters[eventName]();
      const events = await contract.queryFilter(filter, fromBlock, toBlock);

      return events.map((event) => {
        // Check if it's an EventLog (has args) or Log (no args)
        const isEventLog = 'args' in event;
        return {
          name: eventName,
          args: isEventLog ? (event as ethers.EventLog).args : undefined,
          blockNumber: event.blockNumber,
          transactionHash: event.transactionHash,
        };
      });
    } catch (error) {
      this.logger.error('Failed to get events by block range', error);
      throw error;
    }
  }
}
