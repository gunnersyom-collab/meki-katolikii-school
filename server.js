
import express from "express";
import cors from "cors";
import admin from "firebase-admin";

const app = express();
const PORT = process.env.PORT || 3000;

// =====================================
// 1. CORS CONFIGURATION
// =====================================

const allowedOrigins = [
  "https://meki-katolikii-school.onrender.com",
  "https://gunnersyom-collab.github.io"
];

app.use(cors({
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.includes(origin)) {
      return callback(null, true);
    }

    return callback(new Error("Not allowed by CORS"));
  },
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"]
}));

app.use(express.json({ limit: "1mb" }));

// =====================================
// 2. FIREBASE ADMIN INITIALIZATION
// =====================================

if (!process.env.FIREBASE_SERVICE_ACCOUNT) {
  throw new Error("FIREBASE_SERVICE_ACCOUNT is missing.");
}

let serviceAccount;

try {
  serviceAccount = JSON.parse(
    process.env.FIREBASE_SERVICE_ACCOUNT
  );
} catch {
  throw new Error("Invalid FIREBASE_SERVICE_ACCOUNT JSON.");
}

if (admin.apps.length === 0) {
  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount)
  });
}

const auth = admin.auth();
const db = admin.firestore();
const FieldValue = admin.firestore.FieldValue;

// =====================================
// 3. GENERAL API ROUTES
// =====================================

app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Meki Catholic High School API is running.",
    version: "1.1.0"
  });
});

app.get("/health", (req, res) => {
  res.status(200).json({
    success: true,
    status: "healthy"
  });
});

// =====================================
// 4. AUTHENTICATION MIDDLEWARE
// =====================================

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

    const decoded = await auth.verifyIdToken(token, true);

    req.user = decoded;

    return next();

  } catch (error) {
    console.error("Token verification failed:", error.message);

    return res.status(401).json({
      success: false,
      message: "Invalid or expired authentication token."
    });
  }
}

// =====================================
// 5. ADMIN AUTHORIZATION
// =====================================

async function verifyAdmin(req, res, next) {
  try {
    // Admin access requires a trusted custom claim.
    if (req.user.admin !== true) {
      return res.status(403).json({
        success: false,
        message: "Admin access required."
      });
    }

    return next();

  } catch (error) {
    console.error("Admin verification error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Could not verify admin access."
    });
  }
}

// =====================================
// 6. INPUT VALIDATION HELPERS
// =====================================

function cleanString(value) {
  return typeof value === "string" ? value.trim() : "";
}

function validEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

// =====================================
// 7. CREATE STUDENT ACCOUNT
// ADMIN ONLY
// =====================================

app.post(
  "/api/admin/students",
  verifyToken,
  verifyAdmin,
  async (req, res) => {

    let createdUser = null;
    let studentRef = null;

    try {
      const {
        studentId,
        fullName,
        email,
        password,
        grade,
        section,
        academicYear
      } = req.body || {};

      const cleanStudentId = cleanString(studentId);
      const cleanName = cleanString(fullName);
      const cleanEmail = cleanString(email).toLowerCase();
      const cleanGrade = cleanString(grade);
      const cleanSection = cleanString(section);
      const cleanYear = cleanString(academicYear);

      // Required fields
      if (
        !cleanStudentId ||
        !cleanName ||
        !cleanEmail ||
        !password ||
        !cleanGrade ||
        !cleanSection ||
        !cleanYear
      ) {
        return res.status(400).json({
          success: false,
          message: "All student fields are required."
        });
      }

      if (
        typeof password !== "string" ||
        password.length < 8
      ) {
        return res.status(400).json({
          success: false,
          message: "Password must contain at least 8 characters."
        });
      }

      if (!validEmail(cleanEmail)) {
        return res.status(400).json({
          success: false,
          message: "Please provide a valid email address."
        });
      }

      if (
        cleanStudentId.length > 50 ||
        cleanName.length > 120 ||
        cleanGrade.length > 30 ||
        cleanSection.length > 30 ||
        cleanYear.length > 30
      ) {
        return res.status(400).json({
          success: false,
          message: "One or more fields exceed the allowed length."
        });
      }

      // Use student ID as document ID to prevent duplicate IDs.
      studentRef = db
        .collection("students")
        .doc(encodeURIComponent(cleanStudentId));

      await db.runTransaction(async (transaction) => {
        const existing = await transaction.get(studentRef);

        if (existing.exists) {
          const error = new Error("STUDENT_ID_EXISTS");
          throw error;
        }

        // Create Firebase Authentication account.
        createdUser = await auth.createUser({
          email: cleanEmail,
          password,
          displayName: cleanName
        });

        transaction.set(studentRef, {
          uid: createdUser.uid,
          studentId: cleanStudentId,
          fullName: cleanName,
          email: cleanEmail,
          grade: cleanGrade,
          section: cleanSection,
          academicYear: cleanYear,
          role: "student",
          createdAt: FieldValue.serverTimestamp()
        });
      });

      return res.status(201).json({
        success: true,
        message: "Student account created successfully.",
        student: {
          uid: createdUser.uid,
          studentId: cleanStudentId,
          fullName: cleanName,
          email: cleanEmail,
          grade: cleanGrade,
          section: cleanSection,
          academicYear: cleanYear
        }
      });

    } catch (error) {
      console.error("Student creation error:", error);

      // Roll back Auth account if Firestore operation fails.
      if (createdUser) {
        try {
          await auth.deleteUser(createdUser.uid);
        } catch (rollbackError) {
          console.error("Account rollback error:", rollbackError);
        }
      }

      if (error.message === "STUDENT_ID_EXISTS") {
        return res.status(409).json({
          success: false,
          message: "Student ID already exists."
        });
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

// =====================================
// 8. GET STUDENT PROFILE
// AUTHENTICATED STUDENT
// =====================================

app.get(
  "/api/student/profile",
  verifyToken,
  async (req, res) => {
    try {
      // Document ID is based on the student's studentId.
      // Query by UID to support existing student documents.
      const profile = await db
        .collection("students")
        .where("uid", "==", req.user.uid)
        .limit(1)
        .get();

      if (profile.empty) {
        return res.status(404).json({
          success: false,
          message: "Student profile not found."
        });
      }

      const student = profile.docs[0].data();

      return res.status(200).json({
        success: true,
        student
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

// =====================================
// 9. UNKNOWN ROUTES
// =====================================

app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "API endpoint not found."
  });
});

// =====================================
// 10. GLOBAL ERROR HANDLER
// =====================================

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

  if (error instanceof SyntaxError && error.status === 400) {
    return res.status(400).json({
      success: false,
      message: "Invalid JSON request body."
    });
  }

  return res.status(500).json({
    success: false,
    message: "Internal server error."
  });
});

// =====================================
// 11. START SERVER
// =====================================

app.listen(PORT, "0.0.0.0", () => {
  console.log(`Meki School API running on port ${PORT}`);
});
