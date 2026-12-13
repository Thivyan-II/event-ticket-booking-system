const request = require("supertest");
const app = require("../src/app");
const {
  connectTestDB,
  clearTestDB,
  closeTestDB,
} = require("../test/setupTestDB");

beforeAll(async () => await connectTestDB());
afterEach(async () => await clearTestDB());
afterAll(async () => await closeTestDB());

describe("Auth Endpoints", () => {
  it("should register a new user and return a JWT token", async () => {
    const res = await request(app).post("/api/auth/register").send({
      name: "Alice",
      email: "alice@example.com",
      password: "password123",
    });

    expect(res.statusCode).toBe(201);
    expect(res.body).toHaveProperty("token");
    expect(res.body.user.email).toBe("alice@example.com");
    expect(res.body.user).not.toHaveProperty("password");
  });

  it("should reject duplicate email registration", async () => {
    await request(app).post("/api/auth/register").send({
      name: "Alice",
      email: "alice@example.com",
      password: "password123",
    });

    const res = await request(app).post("/api/auth/register").send({
      name: "Alice 2",
      email: "alice@example.com",
      password: "password123",
    });

    expect(res.statusCode).toBe(400);
  });

  it("should login an existing user with valid credentials", async () => {
    await request(app)
      .post("/api/auth/register")
      .send({ name: "Bob", email: "bob@example.com", password: "password123" });

    const res = await request(app)
      .post("/api/auth/login")
      .send({ email: "bob@example.com", password: "password123" });

    expect(res.statusCode).toBe(200);
    expect(res.body).toHaveProperty("token");
  });

  it("should reject invalid password on login", async () => {
    await request(app)
      .post("/api/auth/register")
      .send({ name: "Bob", email: "bob@example.com", password: "password123" });

    const res = await request(app)
      .post("/api/auth/login")
      .send({ email: "bob@example.com", password: "wrongpassword" });

    expect(res.statusCode).toBe(401);
  });
});
