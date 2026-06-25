import { Injectable } from '@nestjs/common';
import { randomUUID, createHash } from 'crypto';

@Injectable()
export class TokenService {
  createSessionId() {
    return randomUUID();
  }

  hashToken(token: string) {
    return createHash('sha256').update(token).digest('hex');
  }
}

