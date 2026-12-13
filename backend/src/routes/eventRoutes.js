// backend/src/routes/eventRoutes.js
const express = require("express");
const { protect, adminOnly } = require("../middleware/authMiddleware");
const eventController = require("../controllers/eventController");
const bookingController = require("../controllers/bookingController");

const router = express.Router();

router.use(protect); // All event endpoints are protected

router.get("/search", eventController.searchEvents); // Must precede /:id
router.get("/", eventController.getEvents);
router.post("/", adminOnly, eventController.createEvent);
router.put("/:id", adminOnly, eventController.updateEvent);
router.delete("/:id", adminOnly, eventController.deleteEvent);
router.post("/:id/add-seats", adminOnly, eventController.addSeats);
router.post("/:id/book", bookingController.bookEvent);

module.exports = router;
