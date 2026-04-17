export class AppError extends Error {
  constructor(
    public readonly code: string,
    message: string,
    public readonly statusCode: number = 400,
    public readonly retryable: boolean = false,
  ) {
    super(message)
    this.name = 'AppError'
  }
}

export const Errors = {
  unauthorized: () => new AppError('UNAUTHORIZED', 'Authentication required', 401),
  forbidden: () => new AppError('FORBIDDEN', 'Access denied', 403),
  notFound: (resource: string) => new AppError('NOT_FOUND', `${resource} not found`, 404),
  conflict: (msg: string) => new AppError('CONFLICT', msg, 409),
  validation: (msg: string) => new AppError('VALIDATION_ERROR', msg, 400),
  paymentFailed: (msg = 'Payment failed') =>
    new AppError('PAYMENT_FAILED', msg, 402, true),
  warehouseFailed: (msg = 'Warehouse operation failed') =>
    new AppError('WAREHOUSE_FAILED', msg, 503, true),
}
