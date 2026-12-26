
import express from "express";
import cors from "cors";
import admin from "firebase-admin";

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors({
  origin: [
    "https://meki-katolikii-school.onrender.com",
    "https://gunnersyom-collab.github.io"
  ]
}));

app.use(express.json());

if (!process.env.FIREBASE_SERVICE_ACCOUNT) {
  throw new Error("FIREBASE_SERVICE_ACCOUNT environment variable is missing.");
}

const serviceAccount = JSON.parse(
  process.env.FIREBASE_SERVICE_ACCOUNT
);

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount)
});

const auth = admin.auth();
const db = admin.firestore();

// Check server status
app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "Meki Catholic High School API is running."
  });
});

// Health check
app.get("/health", (req, res) => {
  res.json({ status: "healthy" });
});

// Verify Firebase login token
async function verifyAdmin(req, res, next) {
  try {
    const header = req.headers.authorization || "";

    if (!header.startsWith("Bearer ")) {
      return res.status(401).json({
        success: false,
        message: "Authentication required."
      });
    }

    const token = header.split("Bearer ")[1];
    const decoded = await auth.verifyIdToken(token);

    if (decoded.admin !== true) {
      return res.status(403).json({
        success: false,
        message: "Admin access required."
      });
    }

    req.adminUser = decoded;
    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: "Invalid authentication token."
    });
  }
}

// Create student account (admin only)
app.post("/api/admin/students", verifyAdmin, async (req, res) => {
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

    if (password.length < 8) {
      return res.status(400).json({
        success: false,
        message: "Password must contain at least 8 characters."
      });
    }

    const existing = await db.collection("students")
      .where("studentId", "==", studentId)
      .limit(1)
      .get();

    if (!existing.empty) {
      return res.status(409).json({
        success: false,
        message: "Student ID already exists."
      });
    }

    const user = await auth.createUser({
      email,
      password,
      displayName: fullName
    });

    await db.collection("students").doc(user.uid).set({
      uid: user.uid,
      studentId,
      fullName,
      email,
      grade,
      section,
      academicYear,
      role: "student",
      createdAt: admin.firestore.FieldValue.serverTimestamp()
    });

    return res.status(201).json({
      success: true,
      message: "Student account created successfully.",
      student: {
        uid: user.uid,
        studentId,
        fullName,
        email,
        grade,
        section,
        academicYear
      }
    });

  } catch (error) {
    console.error("Student creation error:", error);

    return res.status(500).json({
      success: false,
      message: "Could not create student account."
    });
  }
});

// Get individual student profile
app.get("/api/student/profile", async (req, res) => {
  try {
    const header = req.headers.authorization || "";

    if (!header.startsWith("Bearer ")) {
      return res.status(401).json({
        success: false,
        message: "Authentication required."
      });
    }

    const token = header.split("Bearer ")[1];
    const decoded = await auth.verifyIdToken(token);

    const profile = await db.collection("students")
      .doc(decoded.uid)
      .get();

    if (!profile.exists) {
      return res.status(404).json({
        success: false,
        message: "Student profile not found."
      });
    }

    return res.json({
      success: true,
      student: profile.data()
    });

  } catch (error) {
    console.error("Profile error:", error);

    return res.status(401).json({
      success: false,
      message: "Could not load student profile."
    });
  }
});

// Handle unknown routes
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "API endpoint not found."
  });
});

app.listen(PORT, "0.0.0.0", () => {
  console.log(`Meki School API running on port ${PORT}`);
});
