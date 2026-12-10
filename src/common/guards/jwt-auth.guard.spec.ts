import { UnauthorizedException } from '@nestjs/common';
import { JwtAuthGuard } from './jwt-auth.guard';

describe('JwtAuthGuard', () => {
  const guard = new JwtAuthGuard();

  it('returns user when authentication succeeds', () => {
    const user = { id: 'org-1', email: 'a@b.com', name: 'Org' };
    expect(guard.handleRequest(null, user, undefined)).toEqual(user);
  });

  it('throws clear message on expired JWT', () => {
    expect(() =>
      guard.handleRequest(null, false, { name: 'TokenExpiredError' }),
    ).toThrow(
      new UnauthorizedException(
        'Your session has expired. Please sign in again.',
      ),
    );
  });

  it('throws clear message on invalid JWT', () => {
    expect(() =>
      guard.handleRequest(null, false, { name: 'JsonWebTokenError' }),
    ).toThrow(new UnauthorizedException('Invalid authentication token.'));
  });
});
