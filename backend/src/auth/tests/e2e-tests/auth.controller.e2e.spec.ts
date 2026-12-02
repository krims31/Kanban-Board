process.env.JWT_SECRET = 'test-secret';
process.env.JWT_REFRESH_SECRET = 'test-secret';
import { INestApplication } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../../../app.module';

describe('Auth controller (e2e)', () => {
  let app: INestApplication;
  let jwtService: JwtService;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    jwtService = moduleRef.get(JwtService);
    app = moduleRef.createNestApplication();
    await app.init();
  });

  // Close, otherwise Jest will be loading.
  afterAll(async () => {
    await app.close();
  });

  it('GET /auth/admin → 401 without the token', async () => {
    await request(app.getHttpServer()).get('/auth/admin').expect(401);
  });

  it('GET /auth/admin → 403 for USER', async () => {
    const token = jwtService.sign({ sub: 'u1', role: 'USER' });

    await request(app.getHttpServer())
      .get('/auth/admin')
      .set('Authorization', `Bearer ${token}`)
      .expect(403);
  });

  it('GET /auth/admin → 200 for ADMIN', async () => {
    const token = jwtService.sign({ sub: 'u1', role: 'ADMIN' });

    await request(app.getHttpServer())
      .get('/auth/admin')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);
  });
});
