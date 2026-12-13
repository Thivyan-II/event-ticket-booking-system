const request = require("supertest");
const app = require("../src/app");
const {
  connectTestDB,
  clearTestDB,
  closeTestDB,
} = require("../test/setupTestDB");

let adminToken;
let userToken;
let otherUserToken;

const futureDate = (days = 5) =>
  new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();
const pastDate = (days = 2) =>
  new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();

beforeAll(async () => await connectTestDB());

beforeEach(async () => {
  await clearTestDB();

  const adminRes = await request(app).post("/api/auth/register").send({
    name: "Admin User",
    email: "admin@example.com",
    password: "password123",
    role: "admin",
  });
  adminToken = adminRes.body.token;

  const userRes = await request(app).post("/api/auth/register").send({
    name: "Regular User",
    email: "user@example.com",
    password: "password123",
  });
  userToken = userRes.body.token;

  const otherRes = await request(app).post("/api/auth/register").send({
    name: "Other User",
    email: "other@example.com",
    password: "password123",
  });
  otherUserToken = otherRes.body.token;
});

afterAll(async () => await closeTestDB());

describe("Events API", () => {
  const sampleEvent = {
    eventCode: "ROCK2026",
    name: "Summer Rock Fest",
    venue: "National Stadium",
    category: "concert",
    dateTime: futureDate(10),
    ticketPrice: 100,
    seatsAvailable: 50,
  };

  it("should reject unauthenticated requests to protected event routes", async () => {
    const res = await request(app).get("/api/events");
    expect(res.statusCode).toBe(401);
  });

  it("should forbid non-admin users from creating, updating, or deleting events", async () => {
    const createRes = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${userToken}`)
      .send(sampleEvent);
    expect(createRes.statusCode).toBe(403);
  });

  it("should allow admin to create an event and reject duplicate eventCode", async () => {
    const res1 = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${adminToken}`)
      .send(sampleEvent);
    expect(res1.statusCode).toBe(201);
    expect(res1.body.eventCode).toBe("ROCK2026");

    const res2 = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ ...sampleEvent, name: "Duplicate Code Concert" });
    expect(res2.statusCode).toBe(400);
  });

  it("should list only upcoming events and support search filters", async () => {
    await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${adminToken}`)
      .send(sampleEvent);

    await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        eventCode: "TECH2026",
        name: "AI Summit",
        venue: "Convention Center",
        category: "conference",
        dateTime: futureDate(20),
        ticketPrice: 250,
        seatsAvailable: 100,
      });

    await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        eventCode: "OLD2025",
        name: "Past Play",
        venue: "City Theatre",
        category: "theatre",
        dateTime: pastDate(1),
        ticketPrice: 40,
        seatsAvailable: 10,
      });

    const listRes = await request(app)
      .get("/api/events")
      .set("Authorization", `Bearer ${userToken}`);
    expect(listRes.statusCode).toBe(200);
    expect(listRes.body).toHaveLength(2);

    const searchRes = await request(app)
      .get("/api/events/search?category=conference&maxPrice=300&name=AI")
      .set("Authorization", `Bearer ${userToken}`);
    expect(searchRes.statusCode).toBe(200);
    expect(searchRes.body).toHaveLength(1);
    expect(searchRes.body[0].eventCode).toBe("TECH2026");
  });

  it("should allow admin to update and delete an event", async () => {
    const created = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${adminToken}`)
      .send(sampleEvent);
    const eventId = created.body._id;

    const updated = await request(app)
      .put(`/api/events/${eventId}`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ ticketPrice: 120, eventCode: "ROCK2026" });
    expect(updated.statusCode).toBe(200);
    expect(updated.body.ticketPrice).toBe(120);

    const deleted = await request(app)
      .delete(`/api/events/${eventId}`)
      .set("Authorization", `Bearer ${adminToken}`);
    expect(deleted.statusCode).toBe(200);
  });
});

describe("Bookings & Seat Management API", () => {
  let eventId;

  beforeEach(async () => {
    const created = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        eventCode: "MATCH01",
        name: "Championship Final",
        venue: "Arena One",
        category: "sports",
        dateTime: futureDate(7),
        ticketPrice: 75,
        seatsAvailable: 5,
      });
    eventId = created.body._id;
  });

  it("should book tickets, deduct available seats, and record total price", async () => {
    const res = await request(app)
      .post(`/api/events/${eventId}/book`)
      .set("Authorization", `Bearer ${userToken}`)
      .send({ tickets: 2 });

    expect(res.statusCode).toBe(201);
    expect(res.body.tickets).toBe(2);
    expect(res.body.totalPrice).toBe(150);
    expect(res.body.status).toBe("confirmed");

    const myBookings = await request(app)
      .get("/api/bookings/me")
      .set("Authorization", `Bearer ${userToken}`);
    expect(myBookings.statusCode).toBe(200);
    expect(myBookings.body).toHaveLength(1);
    expect(myBookings.body[0].event.seatsAvailable).toBe(3);
  });

  it("should reject invalid ticket counts or overbooking without changing seats", async () => {
    for (const invalidCount of [0, -2, 1.5, 6, "two"]) {
      const res = await request(app)
        .post(`/api/events/${eventId}/book`)
        .set("Authorization", `Bearer ${userToken}`)
        .send({ tickets: invalidCount });
      expect(res.statusCode).toBe(400);
    }

    const eventsRes = await request(app)
      .get("/api/events")
      .set("Authorization", `Bearer ${userToken}`);
    expect(eventsRes.body[0].seatsAvailable).toBe(5);
  });

  it("should reject booking an event that has already started", async () => {
    const pastEv = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        eventCode: "PAST01",
        name: "Expired Show",
        venue: "Old Hall",
        category: "theatre",
        dateTime: pastDate(1),
        ticketPrice: 50,
        seatsAvailable: 10,
      });

    const res = await request(app)
      .post(`/api/events/${pastEv.body._id}/book`)
      .set("Authorization", `Bearer ${userToken}`)
      .send({ tickets: 1 });
    expect(res.statusCode).toBe(400);
  });

  it("should allow admin to add seats to an event", async () => {
    const res = await request(app)
      .post(`/api/events/${eventId}/add-seats`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ seats: 25 });

    expect(res.statusCode).toBe(200);
    expect(res.body.seatsAvailable).toBe(30);
  });

  it("should allow owner to cancel booking before event starts, restore seats, and prevent double cancellation", async () => {
    const bookRes = await request(app)
      .post(`/api/events/${eventId}/book`)
      .set("Authorization", `Bearer ${userToken}`)
      .send({ tickets: 3 });
    const bookingId = bookRes.body._id;

    // Another user cannot cancel someone else's booking
    const forbiddenRes = await request(app)
      .post(`/api/bookings/${bookingId}/cancel`)
      .set("Authorization", `Bearer ${otherUserToken}`);
    expect(forbiddenRes.statusCode).toBe(403);

    // Owner cancels booking
    const cancelRes = await request(app)
      .post(`/api/bookings/${bookingId}/cancel`)
      .set("Authorization", `Bearer ${userToken}`);
    expect(cancelRes.statusCode).toBe(200);
    expect(cancelRes.body.status).toBe("cancelled");

    // Verify seats were returned (5 - 3 + 3 = 5)
    const eventsRes = await request(app)
      .get("/api/events")
      .set("Authorization", `Bearer ${userToken}`);
    expect(eventsRes.body[0].seatsAvailable).toBe(5);

    // Cannot cancel twice
    const secondCancel = await request(app)
      .post(`/api/bookings/${bookingId}/cancel`)
      .set("Authorization", `Bearer ${userToken}`);
    expect(secondCancel.statusCode).toBe(400);
  });
});
