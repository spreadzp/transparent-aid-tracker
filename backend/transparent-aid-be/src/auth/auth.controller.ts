import {
  Controller,
  Post,
  Body,
  HttpStatus,
  Get,
  UseGuards,
  Request,
  HttpCode,
  BadRequestException,
} from '@nestjs/common';
import { AuthService } from './auth.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { RefreshTokenDto } from './dto/refresh-token.dto';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { Web3Service, VerifySignatureDto } from '../web3/web3.service';
import { DidVerificationService } from '../did/did-verification.service';

@Controller('api/auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly web3Service: Web3Service,
    private readonly didVerificationService: DidVerificationService,
  ) { }

  @Post('register')
  async register(@Body() registerDto: RegisterDto) {
    const result = await this.authService.register(registerDto);

    return {
      statusCode: HttpStatus.CREATED,
      message: 'User registered successfully',
      data: result,
    };
  }

  @Post('login')
  async login(@Body() loginDto: LoginDto) {
    const result = await this.authService.login(loginDto);

    return {
      statusCode: HttpStatus.OK,
      message: 'Login successful',
      data: result,
    };
  }

  @Post('refresh')
  async refresh(@Body() refreshTokenDto: RefreshTokenDto) {
    const result = await this.authService.refreshTokens(refreshTokenDto);

    return {
      statusCode: HttpStatus.OK,
      message: 'Tokens refreshed successfully',
      data: result,
    };
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  async getProfile(@Request() req: any) {
    // This endpoint will be protected by JWT guard
    const user = await this.authService.validateUser(req.user.sub);

    return {
      statusCode: HttpStatus.OK,
      data: user,
    };
  }

  @Post('logout')
  async logout() {
    // In production, you might want to blacklist the refresh token
    return {
      statusCode: HttpStatus.OK,
      message: 'Logout successful',
    };
  }

  @Post('verify-signature')
  @HttpCode(HttpStatus.OK)
  async verifySignature(@Body() verifySignatureDto: VerifySignatureDto) {
    const result = await this.web3Service.verifySignature(
      verifySignatureDto.message,
      verifySignatureDto.signature,
    );

    if (!result.isValid) {
      throw new BadRequestException(result.error || 'Invalid signature');
    }

    return {
      statusCode: HttpStatus.OK,
      message: 'Signature verified successfully',
      data: {
        walletAddress: result.walletAddress,
        message: result.message,
      },
    };
  }

  @Post('verify-signature-did')
  @HttpCode(HttpStatus.OK)
  async verifySignatureAndGetDID(@Body() verifySignatureDto: VerifySignatureDto) {
    const result = await this.web3Service.verifySignature(
      verifySignatureDto.message,
      verifySignatureDto.signature,
    );

    if (!result.isValid) {
      throw new BadRequestException(result.error || 'Invalid signature');
    }

    // Find DID by wallet address
    const didVerification = await this.didVerificationService.findByWalletAddress(
      result.walletAddress,
    );

    return {
      statusCode: HttpStatus.OK,
      message: 'Signature verified and DID retrieved',
      data: {
        walletAddress: result.walletAddress,
        did: didVerification?.did || null,
        isVerified: didVerification?.isVerified || false,
        verificationDate: didVerification?.verificationDate || null,
      },
    };
  }
}
