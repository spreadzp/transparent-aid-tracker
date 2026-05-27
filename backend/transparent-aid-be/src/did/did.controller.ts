import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Delete,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { DidVerificationService } from './did-verification.service';
import { VerifyDidDto } from './dto/verify-did.dto';
import { DIDDocument } from './did-verification.service';

@Controller('api/did')
export class DidController {
  constructor(private readonly didService: DidVerificationService) {}

  /**
   * Verify a DID
   * POST /api/did/verify
   * 
   * Example curl:
   * curl -X POST http://localhost:3000/api/did/verify \
   *   -H "Content-Type: application/json" \
   *   -d '{"did": "did:ethr:0x1234567890abcdef1234567890abcdef12345678"}'
   */
  @Post('verify')
  @HttpCode(HttpStatus.OK)
  async verifyDID(@Body() verifyDidDto: VerifyDidDto) {
    const result = await this.didService.verifyDID(verifyDidDto.did);
    return {
      statusCode: HttpStatus.OK,
      data: result,
    };
  }

  /**
   * Resolve a DID document
   * GET /api/did/resolve/:did
   * 
   * Example curl:
   * curl http://localhost:3000/api/did/resolve/did:ethr:0x1234567890abcdef1234567890abcdef12345678
   */
  @Get('resolve/:did')
  async resolveDID(@Param('did') did: string) {
    const didDocument = await this.didService.resolveDID(did);
    if (!didDocument) {
      return {
        statusCode: HttpStatus.NOT_FOUND,
        message: 'DID not found',
        data: null,
      };
    }
    return {
      statusCode: HttpStatus.OK,
      data: didDocument,
    };
  }

  /**
   * Register a new DID
   * POST /api/did/register
   * 
   * Example curl:
   * curl -X POST http://localhost:3000/api/did/register \
   *   -H "Content-Type: application/json" \
   *   -d '{
   *     "did": "did:ethr:0xABCDEF1234567890ABCDEF1234567890ABCDEF12",
   *     "publicKey": "0xABCDEF1234567890ABCDEF1234567890ABCDEF12",
   *     "authentication": ["key-1"],
   *     "serviceEndpoints": {
   *       "did-communication": "https://example.com/did-comm"
   *     },
   *     "owner": "0xABCDEF1234567890ABCDEF1234567890ABCDEF12",
   *     "attributes": {
   *       "name": "Test User",
   *       "email": "test@example.com",
   *       "role": "donor"
   *     }
   *   }'
   */
  @Post('register')
  @HttpCode(HttpStatus.CREATED)
  async registerDID(@Body() didDocument: DIDDocument) {
    const registered = await this.didService.registerDID(didDocument);
    return {
      statusCode: HttpStatus.CREATED,
      message: 'DID registered successfully',
      data: registered,
    };
  }

  /**
   * Revoke a DID
   * DELETE /api/did/revoke/:did
   * 
   * Example curl:
   * curl -X DELETE http://localhost:3000/api/did/revoke/did:ethr:0x1234567890abcdef1234567890abcdef12345678
   */
  @Delete('revoke/:did')
  async revokeDID(@Param('did') did: string) {
    const revoked = await this.didService.revokeDID(did);
    if (!revoked) {
      return {
        statusCode: HttpStatus.NOT_FOUND,
        message: 'DID not found or already revoked',
        data: null,
      };
    }
    return {
      statusCode: HttpStatus.OK,
      message: 'DID revoked successfully',
      data: { did, revoked: true },
    };
  }

  /**
   * Find DID by wallet address
   * GET /api/did/wallet/:walletAddress
   * 
   * Example curl:
   * curl http://localhost:3000/api/did/wallet/0x1234567890abcdef1234567890abcdef12345678
   */
  @Get('wallet/:walletAddress')
  async findByWalletAddress(@Param('walletAddress') walletAddress: string) {
    const didVerification = await this.didService.findByWalletAddress(walletAddress);
    if (!didVerification) {
      return {
        statusCode: HttpStatus.NOT_FOUND,
        message: 'No DID found for this wallet address',
        data: null,
      };
    }
    return {
      statusCode: HttpStatus.OK,
      data: didVerification,
    };
  }
}
