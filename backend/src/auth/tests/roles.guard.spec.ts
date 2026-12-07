import { ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { RolesGuard } from '../RolesGuard';

describe('RolesGuard', () => {
  let guard: RolesGuard;
  let reflector: Reflector;

  beforeEach(() => {
    reflector = new Reflector();
    guard = new RolesGuard(reflector);
  });

  const mockContext = (role?: string) =>
    ({
      switchToHttp: () => ({
        getRequest: () => ({ user: role ? { role } : undefined }),
      }),
      getHandler: () => ({}),
      getClass: () => ({}),
    }) as unknown as ExecutionContext;

  it('returns false for USER when ADMIN required', () => {
    jest.spyOn(reflector, 'get').mockReturnValue(['ADMIN']);
    expect(guard.canActivate(mockContext('USER'))).toBe(false);
  });

  it('returns true for ADMIN when ADMIN required', () => {
    jest.spyOn(reflector, 'get').mockReturnValue(['ADMIN']);
    expect(guard.canActivate(mockContext('ADMIN'))).toBe(true);
  });

  it('returns true when no roles required', () => {
    jest.spyOn(reflector, 'get').mockReturnValue(undefined);
    expect(guard.canActivate(mockContext('USER'))).toBe(true);
  });

  it('returns false when user is missing', () => {
    jest.spyOn(reflector, 'get').mockReturnValue(['ADMIN']);
    expect(guard.canActivate(mockContext())).toBe(false);
  });
});
