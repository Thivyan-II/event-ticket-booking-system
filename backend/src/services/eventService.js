const Event = require("../models/Event");

const createHttpError = (message, statusCode) => {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
};

const createEvent = async (data) => {
  if (!data.eventCode) {
    throw createHttpError("Event code is required", 400);
  }
  const normalizedCode = data.eventCode.trim().toUpperCase();
  const existing = await Event.findOne({ eventCode: normalizedCode });
  if (existing) {
    throw createHttpError(`Event code '${normalizedCode}' already exists`, 400);
  }

  return Event.create({ ...data, eventCode: normalizedCode });
};

const getUpcomingEvents = async () => {
  return Event.find({ dateTime: { $gt: new Date() } }).sort({ dateTime: 1 });
};

const searchEvents = async ({
  name,
  venue,
  category,
  startDate,
  endDate,
  minPrice,
  maxPrice,
}) => {
  const filter = {};

  if (name) filter.name = { $regex: name, $options: "i" };
  if (venue) filter.venue = { $regex: venue, $options: "i" };
  if (category) filter.category = category.toLowerCase();

  if (startDate || endDate) {
    filter.dateTime = {};
    if (startDate) filter.dateTime.$gte = new Date(startDate);
    if (endDate) filter.dateTime.$lte = new Date(endDate);
  }

  if (minPrice !== undefined || maxPrice !== undefined) {
    filter.ticketPrice = {};
    if (minPrice !== undefined && minPrice !== "")
      filter.ticketPrice.$gte = Number(minPrice);
    if (maxPrice !== undefined && maxPrice !== "")
      filter.ticketPrice.$lte = Number(maxPrice);
  }

  return Event.find(filter).sort({ dateTime: 1 });
};

const updateEvent = async (id, updateData) => {
  if (updateData.eventCode) {
    const normalizedCode = updateData.eventCode.trim().toUpperCase();
    const duplicate = await Event.findOne({
      eventCode: normalizedCode,
      _id: { $ne: id },
    });
    if (duplicate) {
      throw createHttpError(
        `Event code '${normalizedCode}' already exists`,
        400,
      );
    }
    updateData.eventCode = normalizedCode;
  }

  const updated = await Event.findByIdAndUpdate(id, updateData, {
    new: true,
    runValidators: true,
  });
  if (!updated) throw createHttpError("Event not found", 404);
  return updated;
};

const deleteEvent = async (id) => {
  const deleted = await Event.findByIdAndDelete(id);
  if (!deleted) throw createHttpError("Event not found", 404);
  return deleted;
};

const addSeats = async (id, seats) => {
  if (typeof seats !== "number" || !Number.isInteger(seats) || seats < 1) {
    throw createHttpError("Seats to add must be a positive whole number", 400);
  }

  const updated = await Event.findByIdAndUpdate(
    id,
    { $inc: { seatsAvailable: seats } },
    { new: true },
  );
  if (!updated) throw createHttpError("Event not found", 404);
  return updated;
};

module.exports = {
  createEvent,
  getUpcomingEvents,
  searchEvents,
  updateEvent,
  deleteEvent,
  addSeats,
};
