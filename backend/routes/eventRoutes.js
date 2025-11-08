import express from "express";
import {
  getAllEvents,
  getEventById,
  createEvent,
  approveEvent,
  deleteEvent,
  updateEvent
} from "../controllers/eventController.js";
import multer from "multer";
import path from "path";

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, "uploads/"), // store in /uploads folder
  filename: (req, file, cb) => cb(null, Date.now() + path.extname(file.originalname))
});

const upload = multer({ storage });
const router = express.Router();

// Get all events (admin view)
router.get("/", getAllEvents);

router.post("/", upload.single("event-image"), createEvent);
router.put("/:id", upload.single("event-image"), updateEvent);


// Get specific event by ID
router.get("/:id", getEventById);

// Create new event (organizer)
router.post("/", createEvent);

// Approve event (admin)
router.put("/:id/approve", approveEvent);

// Reject/Delete event (admin)
router.delete("/:id", deleteEvent);



export default router;
