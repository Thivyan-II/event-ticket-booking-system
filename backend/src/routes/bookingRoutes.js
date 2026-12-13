// backend/src/routes/bookingRoutes.js
const express = require("express");
const { protect } = require("../middleware/authMiddleware");
const bookingController = require("../controllers/bookingController");

const router = express.Router();

router.use(protect); // All booking endpoints are protected

router.get("/me", bookingController.getMyBookings);
router.post("/:id/cancel", bookingController.cancelMyBooking);

module.exports = router;
