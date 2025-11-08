import express from "express";
import { createBooking, getAllBookings, getUserBookings , getTicketById } from "../controllers/bookingController.js";

const router = express.Router();

//POST-when a user books
router.post("/", createBooking);
//GET-when admin loads the dashboard
router.get("/", getAllBookings);
router.get("/user/:userId", getUserBookings);
router.get("/ticket/:ticketId", getTicketById);





export default router;
