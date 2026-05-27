import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ethers } from 'ethers';
import * as fs from 'fs';
import * as path from 'path';

interface DeploymentInfo {
  network: string;
  chainId: string;
  deployer: string;
  contracts: {
    campaignFactory: {
      proxy: string;
      implementation: string;
    };
    nftVoucher: {
      proxy: string;
      implementation: string;
    };
  };
  deploymentTime: string;
}

@Injectable()
export class BlockchainService implements OnModuleInit {
  private readonly logger = new Logger(BlockchainService.name);
  private provider: ethers.JsonRpcProvider | null = null;
  private signer: ethers.Signer | null = null;
  private campaignFactory: ethers.Contract | null = null;
  private nftVoucher: ethers.Contract | null = null;
  private deploymentInfo: DeploymentInfo | null = null;

  constructor(private configService: ConfigService) { }

  async onModuleInit() {
    await this.initialize();
  }

  private async initialize() {
    try {
      const network = this.configService.get<string>(
        'BLOCKCHAIN_NETWORK',
        'localhost',
      );
      const rpcUrl = this.configService.get<string>('BLOCKCHAIN_RPC_URL');

      // Load deployment info
      this.deploymentInfo = this.loadDeploymentInfo(network);

      // Initialize provider
      this.provider = new ethers.JsonRpcProvider(rpcUrl);

      // Verify connection
      const chainId = await this.provider.getNetwork();
      this.logger.log(
        `Connected to network: ${chainId.name} (${chainId.chainId})`,
      );

      // Initialize signer (optional, for write operations)
      const privateKey = this.configService.get<string>(
        'BLOCKCHAIN_PRIVATE_KEY',
      );
      if (privateKey) {
        this.signer = new ethers.Wallet(privateKey, this.provider);
        const signerAddress = await this.signer.getAddress();
        this.logger.log(`Signer initialized: ${signerAddress}`);
      }

      // Load contract ABIs
      const campaignFactoryABI = this.loadABI('CampaignFactory');
      const nftVoucherABI = this.loadABI('NFTVoucher');

      // Initialize contracts
      this.campaignFactory = new ethers.Contract(
        this.deploymentInfo.contracts.campaignFactory.proxy,
        campaignFactoryABI,
        this.signer || this.provider,
      );

      this.nftVoucher = new ethers.Contract(
        this.deploymentInfo.contracts.nftVoucher.proxy,
        nftVoucherABI,
        this.signer || this.provider,
      );

      this.logger.log('Blockchain service initialized successfully');
    } catch (error) {
      this.logger.error('Failed to initialize blockchain service', error);
      throw error;
    }
  }

  private loadDeploymentInfo(network: string): DeploymentInfo {
    const deploymentPath = path.join(
      process.cwd(),
      `../../../apps/blockchain/app/deployments/${network}.json`,
    );

    if (!fs.existsSync(deploymentPath)) {
      throw new Error(`Deployment file not found: ${deploymentPath}`);
    }

    const data = fs.readFileSync(deploymentPath, 'utf-8');
    return JSON.parse(data);
  }

  public loadABI(contractName: string): any[] {
    const abiPath = path.join(
      process.cwd(),
      `../../../apps/blockchain/app/abis/${contractName}.json`,
    );

    if (!fs.existsSync(abiPath)) {
      throw new Error(`ABI file not found: ${abiPath}`);
    }

    const data = fs.readFileSync(abiPath, 'utf-8');
    return JSON.parse(data);
  }

  // Getters
  getProvider(): ethers.JsonRpcProvider {
    if (!this.provider) {
      throw new Error('Provider not initialized');
    }
    return this.provider;
  }

  getSigner(): ethers.Signer {
    if (!this.signer) {
      throw new Error(
        'Signer not initialized. Set BLOCKCHAIN_PRIVATE_KEY env variable',
      );
    }
    return this.signer;
  }

  getCampaignFactory(): ethers.Contract {
    if (!this.campaignFactory) {
      throw new Error('CampaignFactory contract not initialized');
    }
    return this.campaignFactory;
  }

  getNFTVoucher(): ethers.Contract {
    if (!this.nftVoucher) {
      throw new Error('NFTVoucher contract not initialized');
    }
    return this.nftVoucher;
  }

  getDeploymentInfo(): DeploymentInfo {
    if (!this.deploymentInfo) {
      throw new Error('Deployment info not loaded');
    }
    return this.deploymentInfo;
  }

  // Utility methods
  isConnected(): boolean {
    return (
      this.provider !== null &&
      this.campaignFactory !== null &&
      this.nftVoucher !== null
    );
  }

  getNetworkName(): string {
    return this.deploymentInfo?.network || 'unknown';
  }

  getChainId(): string {
    return this.deploymentInfo?.chainId || 'unknown';
  }

  async mintDonorNFT(params: {
    to: string;
    donationAmount: string;
  }): Promise<{ tokenId: bigint; transactionHash: string }> {
    try {
      this.logger.log('Minting donor NFT', {
        to: params.to,
        amount: params.donationAmount,
      });

      // Validate parameters
      if (!params.to || params.to === '0x0' || !ethers.isAddress(params.to)) {
        throw new Error('Invalid recipient address');
      }

      const donationAmount = ethers.parseEther(params.donationAmount);
      if (donationAmount === 0n) {
        throw new Error('Donation amount must be greater than zero');
      }

      // Generate unique tokenId (using timestamp + random)
      const tokenId =
        BigInt(Date.now()) + BigInt(Math.floor(Math.random() * 10000));

      // Get signer for write operations
      const signer = this.getSigner();

      // Get NFT Voucher contract
      const nftVoucher = this.getNFTVoucher();

      // Call mint (isSoulbound = false for donor NFT)
      const tx = await nftVoucher.mint(
        params.to,
        tokenId,
        donationAmount,
        false,
      );

      this.logger.log('NFT mint transaction submitted', { txHash: tx.hash });

      // Wait for transaction confirmation
      const receipt = await tx.wait();

      if (!receipt) {
        throw new Error('Transaction receipt not found');
      }

      this.logger.log('Donor NFT minted successfully', {
        tokenId: tokenId.toString(),
        transactionHash: receipt.hash,
      });

      return {
        tokenId,
        transactionHash: receipt.hash,
      };
    } catch (error) {
      this.logger.error('Failed to mint donor NFT', error);
      throw error;
    }
  }

  async mintRecipientSBT(params: {
    to: string;
    donationAmount: string;
  }): Promise<{ tokenId: bigint; transactionHash: string }> {
    try {
      this.logger.log('Minting recipient SBT', {
        to: params.to,
        amount: params.donationAmount,
      });

      // Validate parameters
      if (!params.to || params.to === '0x0' || !ethers.isAddress(params.to)) {
        throw new Error('Invalid recipient address');
      }

      const donationAmount = ethers.parseEther(params.donationAmount);
      if (donationAmount === 0n) {
        throw new Error('Donation amount must be greater than zero');
      }

      // Generate unique tokenId (using timestamp + random)
      const tokenId =
        BigInt(Date.now()) + BigInt(Math.floor(Math.random() * 10000));

      // Get signer for write operations
      const signer = this.getSigner();

      // Get NFT Voucher contract
      const nftVoucher = this.getNFTVoucher();

      // Call mint (isSoulbound = true for recipient SBT)
      const tx = await nftVoucher.mint(
        params.to,
        tokenId,
        donationAmount,
        true,
      );

      this.logger.log('SBT mint transaction submitted', { txHash: tx.hash });

      // Wait for transaction confirmation
      const receipt = await tx.wait();

      if (!receipt) {
        throw new Error('Transaction receipt not found');
      }

      this.logger.log('Recipient SBT minted successfully', {
        tokenId: tokenId.toString(),
        transactionHash: receipt.hash,
      });

      return {
        tokenId,
        transactionHash: receipt.hash,
      };
    } catch (error) {
      this.logger.error('Failed to mint recipient SBT', error);
      throw error;
    }
  }

  async createCampaignOnBlockchain(params: {
    name: string;
    description: string;
    targetAmount: string;
    recipient: string;
    deadline: number;
    metadataHash: string;
  }): Promise<{ campaignAddress: string; transactionHash: string }> {
    try {
      this.logger.log('Creating campaign on blockchain', { name: params.name });

      // Validate parameters
      if (!params.name || params.name.trim().length === 0) {
        throw new Error('Campaign name cannot be empty');
      }

      if (!params.description || params.description.trim().length === 0) {
        throw new Error('Campaign description cannot be empty');
      }

      const targetAmount = ethers.parseEther(params.targetAmount);
      if (targetAmount === 0n) {
        throw new Error('Target amount must be greater than zero');
      }

      if (
        !params.recipient ||
        params.recipient === '0x0' ||
        !ethers.isAddress(params.recipient)
      ) {
        throw new Error('Invalid recipient address');
      }

      if (!params.metadataHash || params.metadataHash.trim().length === 0) {
        throw new Error('Metadata hash cannot be empty');
      }

      // Get signer for write operations
      const signer = this.getSigner();

      // Get campaign factory contract
      const campaignFactory = this.getCampaignFactory();

      // Call createCampaign
      const tx = await campaignFactory.createCampaign(
        params.name,
        params.description,
        targetAmount,
        params.recipient,
        params.deadline,
        params.metadataHash,
      );

      this.logger.log('Transaction submitted', { txHash: tx.hash });

      // Wait for transaction confirmation
      const receipt = await tx.wait();

      if (!receipt) {
        throw new Error('Transaction receipt not found');
      }

      // Extract campaign address from event logs
      const campaignCreatedEvent = receipt.logs.find((log: any) => {
        try {
          const parsed = campaignFactory.interface.parseLog(log);
          return parsed && parsed.name === 'CampaignCreated';
        } catch {
          return false;
        }
      });

      if (!campaignCreatedEvent) {
        throw new Error(
          'CampaignCreated event not found in transaction receipt',
        );
      }

      const parsedEvent =
        campaignFactory.interface.parseLog(campaignCreatedEvent);
      if (!parsedEvent || !parsedEvent.args) {
        throw new Error('Failed to parse CampaignCreated event');
      }
      const campaignAddress = parsedEvent.args[0];

      this.logger.log('Campaign created successfully', {
        campaignAddress,
        transactionHash: receipt.hash,
      });

      return {
        campaignAddress,
        transactionHash: receipt.hash,
      };
    } catch (error) {
      this.logger.error('Failed to create campaign on blockchain', error);
      throw error;
    }
  }

  // Read methods for contract data
  async getCampaignInfo(campaignAddress: string): Promise<any> {
    try {
      const campaignABI = this.loadABI('Campaign');
      const campaign = new ethers.Contract(
        campaignAddress,
        campaignABI,
        this.provider,
      );

      const [name, description, targetAmount, recipient, deadline, totalRaised] =
        await Promise.all([
          campaign.name(),
          campaign.description(),
          campaign.targetAmount(),
          campaign.recipient(),
          campaign.deadline(),
          campaign.totalRaised(),
        ]);

      return {
        address: campaignAddress,
        name,
        description,
        targetAmount: ethers.formatEther(targetAmount),
        recipient,
        deadline: deadline.toString(),
        totalRaised: ethers.formatEther(totalRaised),
      };
    } catch (error) {
      this.logger.error('Failed to get campaign info', error);
      throw error;
    }
  }

  async getNFTMetadata(tokenId: bigint): Promise<any> {
    try {
      const nftVoucher = this.getNFTVoucher();

      const [donationAmount, isSoulbound, owner] = await Promise.all([
        nftVoucher.donationAmount(tokenId),
        nftVoucher.isSoulbound(tokenId),
        nftVoucher.ownerOf(tokenId),
      ]);

      return {
        tokenId: tokenId.toString(),
        donationAmount: ethers.formatEther(donationAmount),
        isSoulbound,
        owner,
      };
    } catch (error) {
      this.logger.error('Failed to get NFT metadata', error);
      throw error;
    }
  }

  async getCampaignsByRecipient(recipientAddress: string): Promise<string[]> {
    try {
      const campaignFactory = this.getCampaignFactory();
      const campaigns = await campaignFactory.getCampaignsByRecipient(
        recipientAddress,
      );
      return campaigns;
    } catch (error) {
      this.logger.error('Failed to get campaigns by recipient', error);
      throw error;
    }
  }

  async getAllCampaigns(): Promise<string[]> {
    try {
      const campaignFactory = this.getCampaignFactory();
      const campaigns = await campaignFactory.getAllCampaigns();
      return campaigns;
    } catch (error) {
      this.logger.error('Failed to get all campaigns', error);
      throw error;
    }
  }
}
