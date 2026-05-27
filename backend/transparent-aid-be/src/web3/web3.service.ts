import { Injectable, BadRequestException } from '@nestjs/common';
import { verifyMessage, recoverAddress } from 'ethers';

export interface SignatureVerificationResult {
  isValid: boolean;
  walletAddress: string;
  message?: string;
  error?: string;
}

export interface VerifySignatureDto {
  message: string;
  signature: string;
}

@Injectable()
export class Web3Service {
  /**
   * Verify EIP-191 signed message and extract wallet address
   * @param message Original message that was signed
   * @param signature EIP-191 signature (0x-prefixed hex string)
   * @returns Verification result with wallet address
   */
  async verifySignature(message: string, signature: string): Promise<SignatureVerificationResult> {
    try {
      // Validate inputs
      if (!message || typeof message !== 'string') {
        throw new BadRequestException('Invalid message');
      }

      if (!signature || typeof signature !== 'string') {
        throw new BadRequestException('Invalid signature');
      }

      // Ensure signature has 0x prefix
      const normalizedSignature = signature.startsWith('0x') ? signature : `0x${signature}`;

      // Recover wallet address from signature
      const walletAddress = await recoverAddress(message, normalizedSignature);

      // Verify the signature matches the recovered address
      const isValid = await this.verifyMessage(message, normalizedSignature, walletAddress);

      return {
        isValid,
        walletAddress,
        message,
      };
    } catch (error) {
      return {
        isValid: false,
        walletAddress: '',
        error: error instanceof Error ? error.message : 'Signature verification failed',
      };
    }
  }

  /**
   * Verify that the signature is valid for the given address
   * @param message Original message
   * @param signature EIP-191 signature
   * @param address Expected wallet address
   * @returns true if signature is valid
   */
  private async verifyMessage(message: string, signature: string, address: string): Promise<boolean> {
    try {
      const recoveredAddress = await recoverAddress(message, signature);
      return recoveredAddress.toLowerCase() === address.toLowerCase();
    } catch {
      return false;
    }
  }

  /**
   * Generate a nonce message for wallet signature
   * @param nonce Random nonce value
   * @param timestamp Current timestamp
   * @returns Formatted message for signing
   */
  generateNonceMessage(nonce: string, timestamp: number): string {
    return `Sign this message to verify your wallet ownership.\n\nNonce: ${nonce}\nTimestamp: ${timestamp}`;
  }

  /**
   * Validate Ethereum address format
   * @param address Ethereum address to validate
   * @returns true if address is valid
   */
  isValidAddress(address: string): boolean {
    return /^0x[a-fA-F0-9]{40}$/.test(address);
  }

  /**
   * Normalize Ethereum address to lowercase with 0x prefix
   * @param address Ethereum address
   * @returns Normalized address
   */
  normalizeAddress(address: string): string {
    return address.toLowerCase();
  }
}
