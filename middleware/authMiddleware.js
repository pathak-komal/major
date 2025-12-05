const jwt = require("jsonwebtoken");

// Auth middleware supporting cookie & header
const authMiddleware = (req, res, next) => {
  // 1️⃣ Try to get token from HTTP-only cookie
  let token = req.cookies?.token;

  // 2️⃣ Fallback: check Authorization header
  if (!token) {
    token = req.header("Authorization")?.split(" ")[1];
  }

  if (!token) {
    return res.status(401).json({ msg: "No token, auth denied" });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded.id; // attach user ID to request
    next();
  } catch (err) {
    res.status(401).json({ msg: "Token invalid" });
  }
};

module.exports = authMiddleware;
