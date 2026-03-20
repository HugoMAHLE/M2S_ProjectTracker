import request from 'supertest';
import express from 'express';
import bcrypt from 'bcryptjs';

// Create test app
const app = express();
app.use(express.json());

// Mock data store
const users: any[] = [];
let userIdCounter = 1;

// Routes
app.post('/api/auth/register', async (req, res) => {
  const { email, password, firstName, lastName } = req.body;

  // Validate email
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    return res.status(400).json({ error: { message: 'Invalid email format', code: 'invalid_email' } });
  }

  // Validate password
  if (password.length < 8) {
    return res.status(400).json({ error: { message: 'Password must be at least 8 characters', code: 'weak_password' } });
  }

  // Check if user exists
  const existingUser = users.find(u => u.email === email.toLowerCase());
  if (existingUser) {
    return res.status(400).json({ error: { message: 'Email already registered', code: 'email_exists' } });
  }

  // Create user
  const passwordHash = await bcrypt.hash(password, 10);
  const user = {
    id: `user-${userIdCounter++}`,
    email: email.toLowerCase(),
    firstName,
    lastName,
    role: 'member',
    isActive: true,
    passwordHash,
  };
  users.push(user);

  return res.status(201).json({
    user: {
      id: user.id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      role: user.role,
    },
    accessToken: 'mock-access-token',
    refreshToken: 'mock-refresh-token',
  });
});

app.post('/api/auth/login', async (req, res) => {
  const { email, password } = req.body;

  const user = users.find(u => u.email === email.toLowerCase());
  if (!user) {
    return res.status(401).json({ error: { message: 'Invalid credentials', code: 'invalid_credentials' } });
  }

  if (!user.isActive) {
    return res.status(401).json({ error: { message: 'Account is deactivated', code: 'account_inactive' } });
  }

  const isValid = await bcrypt.compare(password, user.passwordHash);
  if (!isValid) {
    return res.status(401).json({ error: { message: 'Invalid credentials', code: 'invalid_credentials' } });
  }

  return res.json({
    user: {
      id: user.id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      role: user.role,
    },
    accessToken: 'mock-access-token',
    refreshToken: 'mock-refresh-token',
  });
});

describe('Auth API', () => {
  describe('POST /api/auth/register', () => {
    it('should register a new user successfully', async () => {
      const response = await request(app)
        .post('/api/auth/register')
        .send({
          email: 'test@example.com',
          password: 'Test1234',
          firstName: 'John',
          lastName: 'Doe',
        });

      expect(response.status).toBe(201);
      expect(response.body.user).toBeDefined();
      expect(response.body.user.email).toBe('test@example.com');
      expect(response.body.accessToken).toBeDefined();
    });

    it('should return 400 for invalid email format', async () => {
      const response = await request(app)
        .post('/api/auth/register')
        .send({
          email: 'invalid-email',
          password: 'Test1234',
          firstName: 'John',
          lastName: 'Doe',
        });

      expect(response.status).toBe(400);
      expect(response.body.error.code).toBe('invalid_email');
    });

    it('should return 400 for weak password', async () => {
      const response = await request(app)
        .post('/api/auth/register')
        .send({
          email: 'test2@example.com',
          password: 'weak',
          firstName: 'John',
          lastName: 'Doe',
        });

      expect(response.status).toBe(400);
      expect(response.body.error.code).toBe('weak_password');
    });

    it('should return 400 for duplicate email', async () => {
      // First registration
      await request(app)
        .post('/api/auth/register')
        .send({
          email: 'duplicate@example.com',
          password: 'Test1234',
          firstName: 'John',
          lastName: 'Doe',
        });

      // Second registration with same email
      const response = await request(app)
        .post('/api/auth/register')
        .send({
          email: 'duplicate@example.com',
          password: 'Test1234',
          firstName: 'Jane',
          lastName: 'Smith',
        });

      expect(response.status).toBe(400);
      expect(response.body.error.code).toBe('email_exists');
    });
  });

  describe('POST /api/auth/login', () => {
    beforeAll(async () => {
      // Create a test user
      await request(app)
        .post('/api/auth/register')
        .send({
          email: 'logintest@example.com',
          password: 'Test1234',
          firstName: 'Test',
          lastName: 'User',
        });
    });

    it('should login successfully with valid credentials', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'logintest@example.com',
          password: 'Test1234',
        });

      expect(response.status).toBe(200);
      expect(response.body.user).toBeDefined();
      expect(response.body.accessToken).toBeDefined();
    });

    it('should return 401 for non-existent user', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'nonexistent@example.com',
          password: 'Test1234',
        });

      expect(response.status).toBe(401);
      expect(response.body.error.code).toBe('invalid_credentials');
    });

    it('should return 401 for invalid password', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'logintest@example.com',
          password: 'WrongPassword',
        });

      expect(response.status).toBe(401);
      expect(response.body.error.code).toBe('invalid_credentials');
    });
  });
});
