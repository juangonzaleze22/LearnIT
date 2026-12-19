import { HttpException, HttpStatus } from '@nestjs/common';

export class RetryAfterException extends HttpException {
  constructor(
    message: string,
    readonly retryAfterSeconds: number,
    status: HttpStatus = HttpStatus.TOO_MANY_REQUESTS,
  ) {
    super(
      {
        statusCode: status,
        error:
          status === HttpStatus.TOO_MANY_REQUESTS ? 'Too Many Requests' : 'Forbidden',
        message,
      },
      status,
    );
  }
}
