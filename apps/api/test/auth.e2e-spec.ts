import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from '../src/app.module';

describe('AuthController (e2e)', () => {
  let app: INestApplication;
  let accessToken: string;
  const testEmail = `test${Date.now()}@example.com`;
  const testPassword = 'Password123!';

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();
  });

  it('/auth/register (POST)', () => {
    return request(app.getHttpServer())
      .post('/auth/register')
      .send({
        email: testEmail,
        password: testPassword,
        name: 'Test User',
      })
      .expect(201)
      .then((res) => {
        expect(res.body.access_token).toBeDefined();
        accessToken = res.body.access_token;
      });
  });

  it('/auth/login (POST)', () => {
    return request(app.getHttpServer())
      .post('/auth/login')
      .send({
        email: testEmail,
        password: testPassword,
      })
      .expect(200)
      .then((res) => {
        expect(res.body.access_token).toBeDefined();
        // Update token just in case
        accessToken = res.body.access_token;
      });
  });

  it('/auth/profile (GET)', () => {
    return request(app.getHttpServer())
      .get('/auth/profile')
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200)
      .then((res) => {
        expect(res.body.email).toEqual(testEmail);
      });
  });

  it('/auth/profile (GET) - Unauthorized', () => {
    return request(app.getHttpServer())
      .get('/auth/profile')
      .expect(401);
  });

  afterAll(async () => {
    await app.close();
  });
});
