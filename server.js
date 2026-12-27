
import express from "express";
import cors from "cors";
import admin from "firebase-admin";

const app = express();
const PORT = process.env.PORT || 3000;

// ===============================
// 1. MIDDLEWARE CONFIGURATION
// ===============================

const allowedOrigins = [
  "https://meki-katolikii-school.onrender.com",
  "https://gunnersyom-collab.github.io"
];

app.use(cors({
  origin: function (origin, callback) {
    if (!origin || allowedOrigins.includes(origin)) {
      return callback(null, true);
    }

    return callback(new Error("Not allowed by CORS"));
  },
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"]
}));

app.use(express.json({ limit: "1mb" }));

// ===============================
// 2. FIREBASE ADMIN INITIALIZATION
// ===============================

if (!process.env.FIREBASE_SERVICE_ACCOUNT) {
  throw new Error(
    "FIREBASE_SERVICE_ACCOUNT environment variable is missing."
  );
}

let serviceAccount;

try {
  serviceAccount = JSON.parse(
    process.env.FIREBASE_SERVICE_ACCOUNT
  );
} catch (error) {
  throw new Error(
    "FIREBASE_SERVICE_ACCOUNT contains invalid JSON."
  );
}

if (admin.apps.length === 0) {
  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount)
  });
}

const auth = admin.auth();
const db = admin.firestore();

// ===============================
// 3. GENERAL ROUTES
// ===============================

// API status
app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Meki Catholic High School API is running.",
    version: "1.0.0"
  });
});

// Health check
app.get("/health", (req, res) => {
  res.status(200).json({
    success: true,
    status: "healthy"
  });
});

// ===============================
// 4. AUTHENTICATION MIDDLEWARE
// ===============================

async function verifyToken(req, res, next) {
  try {
    const header = req.headers.authorization || "";

    if (!header.startsWith("Bearer ")) {
      return res.status(401).json({
        success: false,
        message: "Authentication required."
      });
    }

    const token = header.substring(7).trim();

    if (!token) {
      return res.status(401).json({
        success: false,
        message: "Authentication token is missing."
      });
    }

    const decoded = await auth.verifyIdToken(token);

    req.user = decoded;

    next();

  } catch (error) {
    return res.status(401).json({
      success: false,
      message: "Invalid or expired authentication token."
    });
  }
}

// Admin authorization
function verifyAdmin(req, res, next) {
  if (req.user.admin !== true) {
    return res.status(403).json({
      success: false,
      message: "Admin access required."
    });
  }

  next();
}

// ===============================
// 5. CREATE STUDENT ACCOUNT
// ADMIN ONLY
// ===============================

app.post(
  "/api/admin/students",
  verifyToken,
  verifyAdmin,
  async (req, res) => {
    let createdUser = null;

    try {
      const {
        studentId,
        fullName,
        email,
        password,
        grade,
        section,
        academicYear
      } = req.body;

      if (
        !studentId ||
        !fullName ||
        !email ||
        !password ||
        !grade ||
        !section ||
        !academicYear
      ) {
        return res.status(400).json({
          success: false,
          message: "All student fields are required."
        });
      }

      const cleanStudentId = String(studentId).trim();
      const cleanName = String(fullName).trim();
      const cleanEmail = String(email).trim().toLowerCase();

      if (password.length < 8) {
        return res.status(400).json({
          success: false,
          message: "Password must contain at least 8 characters."
        });
      }

      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
        return res.status(400).json({
          success: false,
          message: "Please provide a valid email address."
        });
      }

      // Check duplicate student ID
      const existing = await db
        .collection("students")
        .where("studentId", "==", cleanStudentId)
        .limit(1)
        .get();

      if (!existing.empty) {
        return res.status(409).json({
          success: false,
          message: "Student ID already exists."
        });
      }

      // Create Firebase Authentication account
      createdUser = await auth.createUser({
        email: cleanEmail,
        password,
        displayName: cleanName
      });

      // Save student information in Firestore
      await db.collection("students")
        .doc(createdUser.uid)
        .set({
          uid: createdUser.uid,
          studentId: cleanStudentId,
          fullName: cleanName,
          email: cleanEmail,
          grade: String(grade).trim(),
          section: String(section).trim(),
          academicYear: String(academicYear).trim(),
          role: "student",
          createdAt: admin.firestore.FieldValue.serverTimestamp()
        });

      return res.status(201).json({
        success: true,
        message: "Student account created successfully.",
        student: {
          uid: createdUser.uid,
          studentId: cleanStudentId,
          fullName: cleanName,
          email: cleanEmail,
          grade,
          section,
          academicYear
        }
      });

    } catch (error) {
      console.error("Student creation error:", error);

      // Roll back Auth account if Firestore save fails
      if (createdUser) {
        try {
          await auth.deleteUser(createdUser.uid);
        } catch (rollbackError) {
          console.error("Account rollback error:", rollbackError);
        }
      }

      if (error.code === "auth/email-already-exists") {
        return res.status(409).json({
          success: false,
          message: "This email address is already registered."
        });
      }

      return res.status(500).json({
        success: false,
        message: "Could not create student account."
      });
    }
  }
);

// ===============================
// 6. GET STUDENT PROFILE
// ===============================

app.get(
  "/api/student/profile",
  verifyToken,
  async (req, res) => {
    try {
      const profile = await db
        .collection("students")
        .doc(req.user.uid)
        .get();

      if (!profile.exists) {
        return res.status(404).json({
          success: false,
          message: "Student profile not found."
        });
      }

      return res.status(200).json({
        success: true,
        student: profile.data()
      });

    } catch (error) {
      console.error("Profile error:", error);

      return res.status(500).json({
        success: false,
        message: "Could not load student profile."
      });
    }
  }
);

// ===============================
// 7. UNKNOWN ROUTES
// ===============================

app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "API endpoint not found."
  });
});

// ===============================
// 8. GLOBAL ERROR HANDLER
// ===============================

app.use((error, req, res, next) => {
  console.error("Server error:", error.message);

  if (res.headersSent) {
    return next(error);
  }

  if (error.message === "Not allowed by CORS") {
    return res.status(403).json({
      success: false,
      message: "Origin not allowed."
    });
  }

  return res.status(500).json({
    success: false,
    message: "Internal server error."
  });
});

// ===============================
// 9. START SERVER
// ===============================

app.listen(PORT, "0.0.0.0", () => {
  console.log(
    `Meki School API running on port ${PORT}`
  );
});
