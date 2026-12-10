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

    // Loading and initialization app.
    await app.init();
  });

  // Close, otherwise Jest will be loading.
  afterAll(async () => {
    await app.close();
  });

  // Admin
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

  // Me
  it('GET /auth/me -> 401 without the token', async () => {
    await request(app.getHttpServer()).get('/auth/me').expect(401);
  });

  it('GET /auth/me -> 200 with valid token', async () => {
    const token = jwtService.sign({ sub: 'u1', role: 'USER' });

    const res = await request(app.getHttpServer())
      .get('/auth/me')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);

    expect(res.body).toMatchObject({ sub: 'u1', role: 'USER' });
  });

  // Login
  it('POST /auth/login -> 400 with empty email', async () => {
    await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: '', password: '123' })
      .expect(400);
  });

  it('POST /auth/login → 201 with valid credentials', async () => {
    const res = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: 'a@b.c', password: '123' })
      .expect(201);

    expect(res.body).toHaveProperty('access_token');
    expect(res.body).toHaveProperty('refresh_token');
  });
});
