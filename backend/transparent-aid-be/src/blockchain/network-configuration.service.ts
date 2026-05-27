import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ethers } from 'ethers';

export interface NetworkConfig {
  name: string;
  chainId: number;
  rpcUrl: string;
  blockExplorerUrl?: string;
  nativeCurrency: {
    name: string;
    symbol: string;
    decimals: number;
  };
  isTestnet: boolean;
}

export interface NetworkStatus {
  isConnected: boolean;
  chainId?: number;
  blockNumber?: number;
  latency?: number;
}

@Injectable()
export class NetworkConfigurationService {
  private readonly logger = new Logger(NetworkConfigurationService.name);
  private networks: Map<string, NetworkConfig> = new Map();
  private currentNetwork: string = 'localhost';

  // Predefined network configurations
  private readonly predefinedNetworks: Record<string, NetworkConfig> = {
    localhost: {
      name: 'Localhost',
      chainId: 31337,
      rpcUrl: 'http://localhost:8545',
      nativeCurrency: {
        name: 'Ether',
        symbol: 'ETH',
        decimals: 18,
      },
      isTestnet: true,
    },
    sepolia: {
      name: 'Sepolia',
      chainId: 11155111,
      rpcUrl: 'https://sepolia.infura.io/v3/YOUR_INFURA_KEY',
      blockExplorerUrl: 'https://sepolia.etherscan.io',
      nativeCurrency: {
        name: 'Sepolia Ether',
        symbol: 'ETH',
        decimals: 18,
      },
      isTestnet: true,
    },
    mainnet: {
      name: 'Ethereum Mainnet',
      chainId: 1,
      rpcUrl: 'https://mainnet.infura.io/v3/YOUR_INFURA_KEY',
      blockExplorerUrl: 'https://etherscan.io',
      nativeCurrency: {
        name: 'Ether',
        symbol: 'ETH',
        decimals: 18,
      },
      isTestnet: false,
    },
    polygon: {
      name: 'Polygon',
      chainId: 137,
      rpcUrl: 'https://polygon-rpc.com',
      blockExplorerUrl: 'https://polygonscan.com',
      nativeCurrency: {
        name: 'MATIC',
        symbol: 'MATIC',
        decimals: 18,
      },
      isTestnet: false,
    },
    polygonAmoy: {
      name: 'Polygon Amoy',
      chainId: 80002,
      rpcUrl: 'https://rpc-amoy.polygon.technology',
      blockExplorerUrl: 'https://amoy.polygonscan.com',
      nativeCurrency: {
        name: 'MATIC',
        symbol: 'MATIC',
        decimals: 18,
      },
      isTestnet: true,
    },
  };

  constructor(private configService: ConfigService) {
    this.initializeNetworks();
  }

  private initializeNetworks() {
    // Load predefined networks
    Object.entries(this.predefinedNetworks).forEach(([key, config]) => {
      this.networks.set(key, config);
    });

    // Override with environment variables if provided
    const customRpcUrl = this.configService.get<string>('BLOCKCHAIN_RPC_URL');
    const customChainId = this.configService.get<string>('BLOCKCHAIN_CHAIN_ID');
    const customNetworkName = this.configService.get<string>('BLOCKCHAIN_NETWORK');

    if (customRpcUrl && customChainId) {
      const customNetwork: NetworkConfig = {
        name: customNetworkName || 'Custom',
        chainId: parseInt(customChainId, 10),
        rpcUrl: customRpcUrl,
        nativeCurrency: {
          name: 'Ether',
          symbol: 'ETH',
          decimals: 18,
        },
        isTestnet: true,
      };

      this.networks.set('custom', customNetwork);
      this.currentNetwork = 'custom';

      this.logger.log('Custom network configured', {
        name: customNetwork.name,
        chainId: customNetwork.chainId,
      });
    }
  }

  /**
   * Get network configuration by name
   */
  getNetworkConfig(networkName: string): NetworkConfig {
    const config = this.networks.get(networkName);
    if (!config) {
      throw new Error(`Network ${networkName} not found`);
    }
    return config;
  }

  /**
   * Get current network configuration
   */
  getCurrentNetworkConfig(): NetworkConfig {
    return this.getNetworkConfig(this.currentNetwork);
  }

  /**
   * Set current network
   */
  setCurrentNetwork(networkName: string): void {
    if (!this.networks.has(networkName)) {
      throw new Error(`Network ${networkName} not found`);
    }

    this.currentNetwork = networkName;
    this.logger.log(`Current network changed to ${networkName}`);
  }

  /**
   * Get all available networks
   */
  getAllNetworks(): NetworkConfig[] {
    return Array.from(this.networks.values());
  }

  /**
   * Get all testnet networks
   */
  getTestnetNetworks(): NetworkConfig[] {
    return Array.from(this.networks.values()).filter((n) => n.isTestnet);
  }

  /**
   * Get all mainnet networks
   */
  getMainnetNetworks(): NetworkConfig[] {
    return Array.from(this.networks.values()).filter((n) => !n.isTestnet);
  }

  /**
   * Add custom network configuration
   */
  addNetwork(name: string, config: NetworkConfig): void {
    this.networks.set(name, config);
    this.logger.log(`Custom network added: ${name}`);
  }

  /**
   * Remove network configuration
   */
  removeNetwork(name: string): void {
    if (name === this.currentNetwork) {
      throw new Error('Cannot remove current network');
    }

    if (this.networks.delete(name)) {
      this.logger.log(`Network removed: ${name}`);
    }
  }

  /**
   * Get network status
   */
  async getNetworkStatus(networkName?: string): Promise<NetworkStatus> {
    try {
      const config = networkName
        ? this.getNetworkConfig(networkName)
        : this.getCurrentNetworkConfig();

      const provider = new ethers.JsonRpcProvider(config.rpcUrl);
      const startTime = Date.now();

      const network = await provider.getNetwork();
      const blockNumber = await provider.getBlockNumber();

      const latency = Date.now() - startTime;

      return {
        isConnected: true,
        chainId: Number(network.chainId),
        blockNumber,
        latency,
      };
    } catch (error) {
      this.logger.error('Failed to get network status', error);
      return {
        isConnected: false,
      };
    }
  }

  /**
   * Validate network configuration
   */
  validateNetworkConfig(config: NetworkConfig): boolean {
    if (!config.name || config.name.trim().length === 0) {
      return false;
    }

    if (!config.chainId || config.chainId <= 0) {
      return false;
    }

    if (!config.rpcUrl || config.rpcUrl.trim().length === 0) {
      return false;
    }

    if (!config.nativeCurrency || !config.nativeCurrency.symbol) {
      return false;
    }

    return true;
  }

  /**
   * Get block explorer URL for transaction
   */
  getBlockExplorerUrl(txHash: string, networkName?: string): string {
    const config = networkName
      ? this.getNetworkConfig(networkName)
      : this.getCurrentNetworkConfig();

    if (!config.blockExplorerUrl) {
      return '';
    }

    return `${config.blockExplorerUrl}/tx/${txHash}`;
  }

  /**
   * Get block explorer URL for address
   */
  getAddressExplorerUrl(address: string, networkName?: string): string {
    const config = networkName
      ? this.getNetworkConfig(networkName)
      : this.getCurrentNetworkConfig();

    if (!config.blockExplorerUrl) {
      return '';
    }

    return `${config.blockExplorerUrl}/address/${address}`;
  }

  /**
   * Get block explorer URL for block
   */
  getBlockExplorerUrlForBlock(blockNumber: number, networkName?: string): string {
    const config = networkName
      ? this.getNetworkConfig(networkName)
      : this.getCurrentNetworkConfig();

    if (!config.blockExplorerUrl) {
      return '';
    }

    return `${config.blockExplorerUrl}/block/${blockNumber}`;
  }
}
