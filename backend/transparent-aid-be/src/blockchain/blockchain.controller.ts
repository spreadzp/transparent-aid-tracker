import { Controller, Get, Inject, Param, Query } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { BlockchainService } from './blockchain.service';
import { EventListenerService } from './event-listeners/event-listener.service';
import { DeploymentInfoDto } from './dto/deployment-info.dto';
import { ContractAddressesDto } from './dto/contract-addresses.dto';
import { NetworkInfoDto } from './dto/network-info.dto';

@ApiTags('blockchain')
@Controller('blockchain')
export class BlockchainController {
  constructor(
    private readonly blockchainService: BlockchainService,
    @Inject(EventListenerService)
    private readonly eventListenerService: EventListenerService,
  ) { }

  @Get('deployment-info')
  @ApiOperation({ summary: 'Get blockchain deployment info' })
  @ApiResponse({
    status: 200,
    description: 'Returns deployment info',
    type: DeploymentInfoDto,
  })
  getDeploymentInfo(): DeploymentInfoDto {
    return this.blockchainService.getDeploymentInfo();
  }

  @Get('contract-addresses')
  @ApiOperation({ summary: 'Get contract addresses' })
  @ApiResponse({
    status: 200,
    description: 'Returns contract addresses',
    type: ContractAddressesDto,
  })
  getContractAddresses(): ContractAddressesDto {
    const deploymentInfo = this.blockchainService.getDeploymentInfo();
    return {
      campaignFactory: deploymentInfo.contracts.campaignFactory.proxy,
      nftVoucher: deploymentInfo.contracts.nftVoucher.proxy,
    };
  }

  @Get('network-info')
  @ApiOperation({ summary: 'Get network info' })
  @ApiResponse({
    status: 200,
    description: 'Returns network info',
    type: NetworkInfoDto,
  })
  getNetworkInfo(): NetworkInfoDto {
    return {
      network: this.blockchainService.getNetworkName(),
      chainId: this.blockchainService.getChainId(),
      isConnected: this.blockchainService.isConnected(),
    };
  }

  @Get('event-listeners/status')
  @ApiOperation({ summary: 'Get event listeners status' })
  @ApiResponse({ status: 200, description: 'Returns event listeners status' })
  getEventListenersStatus(): Record<string, boolean> {
    return this.eventListenerService.getListenerStatus();
  }

  @Get('nft/:tokenId')
  @ApiOperation({ summary: 'Get NFT metadata by token ID' })
  @ApiResponse({ status: 200, description: 'Returns NFT metadata' })
  async getNFTMetadata(@Param('tokenId') tokenId: string) {
    return this.blockchainService.getNFTMetadata(BigInt(tokenId));
  }

  @Get('nft/balance/:address')
  @ApiOperation({ summary: 'Get NFT balance for address' })
  @ApiResponse({ status: 200, description: 'Returns NFT balance' })
  async getNFTBalance(@Param('address') address: string) {
    const nftVoucher = this.blockchainService.getNFTVoucher();
    const balance = await nftVoucher.balanceOf(address);
    return {
      address,
      balance: balance.toString(),
    };
  }

  @Get('nft/owner/:tokenId')
  @ApiOperation({ summary: 'Get NFT owner by token ID' })
  @ApiResponse({ status: 200, description: 'Returns NFT owner' })
  async getNFTOwner(@Param('tokenId') tokenId: string) {
    const nftVoucher = this.blockchainService.getNFTVoucher();
    const owner = await nftVoucher.ownerOf(BigInt(tokenId));
    return {
      tokenId,
      owner,
    };
  }

  @Get('campaign/:campaignId')
  @ApiOperation({ summary: 'Get campaign info by campaign ID' })
  @ApiResponse({ status: 200, description: 'Returns campaign info' })
  async getCampaignInfo(@Param('campaignId') campaignId: string) {
    return this.blockchainService.getCampaignInfo(campaignId);
  }

  @Get('campaigns/recipient/:recipientAddress')
  @ApiOperation({ summary: 'Get campaigns by recipient address' })
  @ApiResponse({ status: 200, description: 'Returns campaigns for recipient' })
  async getCampaignsByRecipient(@Param('recipientAddress') recipientAddress: string) {
    return this.blockchainService.getCampaignsByRecipient(recipientAddress);
  }

  @Get('campaigns/all')
  @ApiOperation({ summary: 'Get all campaigns' })
  @ApiResponse({ status: 200, description: 'Returns all campaigns' })
  async getAllCampaigns() {
    return this.blockchainService.getAllCampaigns();
  }
}
