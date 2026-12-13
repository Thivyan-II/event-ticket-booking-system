const Event = require("../models/Event");
const Booking = require("../models/Booking");

const createHttpError = (message, statusCode) => {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
};

const bookTickets = async (userId, eventId, tickets) => {
  if (
    typeof tickets !== "number" ||
    !Number.isInteger(tickets) ||
    tickets < 1
  ) {
    throw createHttpError(
      "Ticket count must be a whole number of at least 1",
      400,
    );
  }

  // Atomically verify event hasn't started and has enough seats, then decrement
  const updatedEvent = await Event.findOneAndUpdate(
    {
      _id: eventId,
      dateTime: { $gt: new Date() },
      seatsAvailable: { $gte: tickets },
    },
    { $inc: { seatsAvailable: -tickets } },
    { new: true },
  );

  if (!updatedEvent) {
    const eventExists = await Event.findById(eventId);
    if (!eventExists) throw createHttpError("Event not found", 404);
    if (new Date(eventExists.dateTime) <= new Date()) {
      throw createHttpError(
        "Cannot book tickets for an event that has already started",
        400,
      );
    }
    throw createHttpError("Not enough seats available", 400);
  }

  const totalPrice = updatedEvent.ticketPrice * tickets;
  const booking = await Booking.create({
    user: userId,
    event: eventId,
    tickets,
    totalPrice,
    status: "confirmed",
  });

  return booking;
};

const getUserBookings = async (userId) => {
  return Booking.find({ user: userId })
    .populate("event")
    .sort({ bookedAt: -1 });
};

const cancelBooking = async (userId, bookingId) => {
  const booking = await Booking.findById(bookingId).populate("event");
  if (!booking) {
    throw createHttpError("Booking not found", 404);
  }

  if (booking.user.toString() !== userId) {
    throw createHttpError("You are not authorized to cancel this booking", 403);
  }

  if (booking.status === "cancelled") {
    throw createHttpError("Booking is already cancelled", 400);
  }

  if (!booking.event || new Date(booking.event.dateTime) <= new Date()) {
    throw createHttpError(
      "Cannot cancel a booking after the event has started",
      400,
    );
  }

  // Atomic status transition prevents double cancellation under concurrent requests
  const cancelledBooking = await Booking.findOneAndUpdate(
    { _id: bookingId, status: "confirmed" },
    { status: "cancelled" },
    { new: true },
  ).populate("event");

  if (!cancelledBooking) {
    throw createHttpError("Booking is already cancelled", 400);
  }

  await Event.findByIdAndUpdate(booking.event._id, {
    $inc: { seatsAvailable: booking.tickets },
  });

  return cancelledBooking;
};

module.exports = { bookTickets, getUserBookings, cancelBooking };
