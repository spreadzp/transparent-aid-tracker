import { Module, forwardRef } from '@nestjs/common';
import { BlockchainService } from './blockchain.service';
import { TransactionService } from './transaction.service';
import { GasEstimationService } from './gas-estimation.service';
import { NetworkConfigurationService } from './network-configuration.service';
import { WalletBalanceService } from './wallet-balance.service';
import { TransactionHistoryService } from './transaction-history.service';
import { BlockchainCacheService } from './blockchain-cache.service';
import { BlockchainController } from './blockchain.controller';
import { EventListenerModule } from './event-listeners/event-listener.module';

@Module({
  imports: [forwardRef(() => EventListenerModule)],
  controllers: [BlockchainController],
  providers: [BlockchainService, TransactionService, GasEstimationService, NetworkConfigurationService, WalletBalanceService, TransactionHistoryService, BlockchainCacheService],
  exports: [BlockchainService, TransactionService, GasEstimationService, NetworkConfigurationService, WalletBalanceService, TransactionHistoryService, BlockchainCacheService],
})
export class BlockchainModule { }
