const express = require("express");
const authMiddleware = require("../middleware/auth");
const c = require("./controllers/announcementController");
const { hrDelegate } = require("../middleware/permissions");

const router = express.Router();
router.use(authMiddleware, hrDelegate);

router.get("/", c.getAnnouncements);
router.get("/birthdays", c.getBirthdays);
router.get("/employees", c.requireManager, c.listEmployees);
router.post("/employee-of-month", c.requireManager, c.saveWinner);
router.put("/employee-of-month/:id", c.requireManager, c.saveWinner);
router.delete("/employee-of-month/:id", c.requireManager, c.deleteWinner);

module.exports = router;
