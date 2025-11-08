import express from "express";
import { registerUser, loginUser } from "../controllers/userController.js";
import db from "../db.js";

const router = express.Router();

router.post("/register", registerUser);
router.post("/login", loginUser);

// ✅ Get all users (for admin)
router.get("/", (req, res) => {
  db.query("SELECT id, name, email, role FROM users", (err, result) => {
    if (err) {
      console.error("Error fetching users:", err);
      return res.status(500).json({ success: false, message: "Database error" });
    }
    res.json(result);
  });
});
router.delete("/:id", (req, res) => {
  const { id } = req.params;
  db.query("DELETE FROM users WHERE id = ?", [id], (err) => {
    if (err) return res.status(500).json({ message: "Database error" });
    res.json({ success: true, message: "User deleted" });
  });
});

export default router;
