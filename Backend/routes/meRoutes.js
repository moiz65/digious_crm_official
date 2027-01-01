const express = require("express");
const authMiddleware = require("../middleware/auth");
const c = require("./controllers/meController");

const router = express.Router();
router.use(authMiddleware);

router.get("/", c.getMe);
router.put("/", c.updateMe);
router.post("/password", c.changePassword);
router.post("/photo", c.uploadPhoto);

module.exports = router;
