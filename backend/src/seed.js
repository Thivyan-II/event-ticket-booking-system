require("dotenv").config();
const mongoose = require("mongoose");
const User = require("./models/User");
const Event = require("./models/Event");

const MONGO_URI =
  process.env.MONGO_URI || "mongodb://127.0.0.1:27017/event_booking";

const daysFromNow = (days, hour = 19) => {
  const date = new Date();
  date.setDate(date.getDate() + days);
  date.setHours(hour, 0, 0, 0);
  return date;
};

const sampleEvents = [
  {
    eventCode: "CONC-101",
    name: "Midnight Synthwave Live",
    venue: "Indira Gandhi Indoor Stadium, New Delhi",
    category: "concert",
    dateTime: daysFromNow(5, 20),
    ticketPrice: 75,
    seatsAvailable: 120,
  },
  {
    eventCode: "CONF-202",
    name: "Global AI & Cloud Architecture Summit",
    venue: "Bharat Mandapam Convention Centre, New Delhi",
    category: "conference",
    dateTime: daysFromNow(10, 9),
    ticketPrice: 250,
    seatsAvailable: 85,
  },
  {
    eventCode: "SPRT-303",
    name: "Premier Pro Kabaddi & Futsal Finals",
    venue: "Thyagaraj Sports Complex, New Delhi",
    category: "sports",
    dateTime: daysFromNow(14, 18),
    ticketPrice: 45,
    seatsAvailable: 200,
  },
  {
    eventCode: "THTR-404",
    name: "The Glass Menagerie — Revival",
    venue: "Kamani Auditorium, Mandi House",
    category: "theatre",
    dateTime: daysFromNow(18, 19),
    ticketPrice: 60,
    seatsAvailable: 40,
  },
  {
    eventCode: "CONC-505",
    name: "Acoustic Indie Under the Stars",
    venue: "Sunder Nursery Amphitheatre, New Delhi",
    category: "concert",
    dateTime: daysFromNow(22, 18),
    ticketPrice: 35,
    seatsAvailable: 0, // Useful for demonstrating the disabled "Sold Out" state
  },
  {
    eventCode: "CONF-606",
    name: "Open Source & DevOps Hands-On Workshop",
    venue: "IIIT-Delhi Seminar Hall",
    category: "conference",
    dateTime: daysFromNow(28, 10),
    ticketPrice: 20,
    seatsAvailable: 50,
  },
  {
    eventCode: "OTHR-707",
    name: "Artisan Culinary & Jazz Night",
    venue: "Dhan Mill Compound, Chhatarpur",
    category: "other",
    dateTime: daysFromNow(35, 20),
    ticketPrice: 90,
    seatsAvailable: 30,
  },
];

const seedUsers = async () => {
  const demoUsers = [
    {
      name: "Admin Demo",
      email: "admin@ticketflow.com",
      password: "Password123!",
      role: "admin",
    },
    {
      name: "User Demo",
      email: "user@ticketflow.com",
      password: "Password123!",
      role: "user",
    },
  ];

  for (const u of demoUsers) {
    const exists = await User.findOne({ email: u.email });
    if (!exists) {
      // Use User.create() rather than insertMany() so the pre-save bcrypt hook runs
      await User.create(u);
    }
  }
};

const seedEvents = async () => {
  for (const ev of sampleEvents) {
    await Event.findOneAndUpdate(
      { eventCode: ev.eventCode },
      { $set: ev },
      { upsert: true, new: true, runValidators: true },
    );
  }
};

const runSeed = async () => {
  try {
    await mongoose.connect(MONGO_URI);
    console.log("Connected to MongoDB for seeding...");

    await seedUsers();
    await seedEvents();

    console.log(
      `Seeded ${sampleEvents.length} events and demo accounts successfully.`,
    );
    console.log("Demo Admin -> admin@ticketflow.com / Password123!");
    console.log("Demo User  -> user@ticketflow.com / Password123!");
  } catch (err) {
    console.error("Seeding failed:", err);
    process.exitCode = 1;
  } finally {
    await mongoose.connection.close();
  }
};

runSeed();
