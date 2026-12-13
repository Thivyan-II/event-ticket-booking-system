// backend/src/controllers/bookingController.js
const bookingService = require("../services/bookingService");

const bookEvent = async (req, res, next) => {
  try {
    const booking = await bookingService.bookTickets(
      req.user.id,
      req.params.id,
      req.body.tickets,
    );
    res.status(201).json(booking);
  } catch (err) {
    next(err);
  }
};

const getMyBookings = async (req, res, next) => {
  try {
    const bookings = await bookingService.getUserBookings(req.user.id);
    res.status(200).json(bookings);
  } catch (err) {
    next(err);
  }
};

const cancelMyBooking = async (req, res, next) => {
  try {
    const booking = await bookingService.cancelBooking(
      req.user.id,
      req.params.id,
    );
    res.status(200).json(booking);
  } catch (err) {
    next(err);
  }
};

module.exports = { bookEvent, getMyBookings, cancelMyBooking };
