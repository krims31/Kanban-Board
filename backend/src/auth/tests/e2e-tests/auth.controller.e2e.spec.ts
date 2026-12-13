import { INestApplication, ValidationPipe } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import * as bcrypt from 'bcryptjs';
import 'dotenv/config';
import request from 'supertest';
import { Prisma } from '../../../../generated/prisma/client';
import { AppModule } from '../../../app.module';
import { PrismaService } from '../../../prisma/prisma.service';

describe('Auth controller (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let testUserId: string;
  let jwtService: JwtService;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleRef.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ whitelist: true }));

    // Loading and initialization app.
    await app.init();

    jwtService = moduleRef.get(JwtService);

    prisma = moduleRef.get(PrismaService);

    try {
      const createUser = await prisma.user.create({
        data: {
          username: 'User',
          email: 'test@example.com',
          passwordHash: await bcrypt.hash('123', 10),
        },
      });
      testUserId = createUser.id;
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError) {
        console.log(error.code);
      }
    }
  });

  afterAll(async () => {
    await prisma.user.deleteMany({ where: { email: 'test@example.com' } });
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
    const token = jwtService.sign({
      sub: 'u1',
      email: 'test@example.com',
      role: 'USER',
    });

    const res = await request(app.getHttpServer())
      .get('/auth/me')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);

    expect(res.body).toMatchObject({ role: 'USER' });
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
      .send({ email: 'test@example.com', password: '123' })
      .expect(201);

    expect(res.body).toHaveProperty('access_token');
    expect(res.body).toHaveProperty('refresh_token');
  });

  // Logout
  it('POST /auth/logout -> 401 without token', async () => {
    await request(app.getHttpServer()).post('/auth/logout').expect(401);
  });

  it('POST /auth/logout -> 201 with valid credentials', async () => {
    const token = jwtService.sign({ sub: testUserId, role: 'USER' });

    await request(app.getHttpServer())
      .post('/auth/logout')
      .set('Authorization', `Bearer ${token}`)
      .expect(201);
  });

  // Refresh
});
