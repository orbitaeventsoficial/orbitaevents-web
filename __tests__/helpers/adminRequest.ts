import { NextRequest } from 'next/server';
import { generateCsrfToken } from '@/lib/csrf';

/** Reproduce the admin client's double-submit request without mocking verification. */
export class AdminRequest extends NextRequest {
  constructor(...args: ConstructorParameters<typeof NextRequest>) {
    super(...args);
    if (['POST', 'PATCH', 'PUT', 'DELETE'].includes(this.method)) {
      const token = generateCsrfToken();
      this.cookies.set('csrf-token', token);
      this.headers.set('x-csrf-token', token);
    }
  }
}
