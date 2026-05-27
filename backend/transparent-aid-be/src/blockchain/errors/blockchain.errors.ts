export class BlockchainError extends Error {
  constructor(
    message: string,
    public code: string,
    public details?: any,
  ) {
    super(message);
    this.name = 'BlockchainError';
  }
}

export class ContractError extends BlockchainError {
  constructor(
    message: string,
    public contractName: string,
    public details?: any,
  ) {
    super(message, 'CONTRACT_ERROR', details);
    this.name = 'ContractError';
  }
}

export class TransactionError extends BlockchainError {
  constructor(
    message: string,
    public transactionHash?: string,
    public details?: any,
  ) {
    super(message, 'TRANSACTION_ERROR', details);
    this.name = 'TransactionError';
  }
}

export class NetworkError extends BlockchainError {
  constructor(
    message: string,
    public networkName?: string,
    public details?: any,
  ) {
    super(message, 'NETWORK_ERROR', details);
    this.name = 'NetworkError';
  }
}

export class ValidationError extends BlockchainError {
  constructor(
    message: string,
    public field?: string,
    public details?: any,
  ) {
    super(message, 'VALIDATION_ERROR', details);
    this.name = 'ValidationError';
  }
}
