
import admin from "./_lib/firebaseAdmin.js";
import { requireAdmin } from "./_lib/auth.js";

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");

  if (req.method !== "POST") {
    return res.status(405).json({
      success: false,
      message: "Method Not Allowed"
    });
  }

  const adminUser = await requireAdmin(req, res);
  if (!adminUser) return;

  try {
    const { username, password } = req.body || {};

    if (
      typeof username !== "string" ||
      !/^[a-zA-Z0-9._-]{3,30}$/.test(username.trim()) ||
      username.trim().toLowerCase() === "admin" ||
      typeof password !== "string" ||
      password.length < 12
    ) {
      return res.status(400).json({
        success: false,
        message: "اسم المستخدم غير صالح أو كلمة المرور أقل من 12 حرفًا"
      });
    }

    const projectId = process.env.FIREBASE_PROJECT_ID;

    if (!projectId) {
      throw new Error("Missing Firebase project ID");
    }

    const cleanUsername = username.trim().toLowerCase();

    const email =
      `${cleanUsername}@${projectId}.firebaseapp.com`;

    const employee = await admin.auth().createUser({
      email,
      password,
      displayName: cleanUsername,
      emailVerified: true
    });

    try {
      await admin.auth().setCustomUserClaims(employee.uid, {
        role: "employee"
      });
    } catch (error) {
      await admin.auth().deleteUser(employee.uid);
      throw error;
    }

    return res.status(201).json({
      success: true,
      message: "تم إنشاء حساب الموظف بنجاح",
      username: cleanUsername
    });

  } catch (error) {
    if (error.code === "auth/email-already-exists") {
      return res.status(409).json({
        success: false,
        message: "اسم المستخدم مستخدم بالفعل"
      });
    }

    console.error("Create employee error:", error.message);

    return res.status(500).json({
      success: false,
      message: "حدث خطأ أثناء إنشاء حساب الموظف"
    });
  }
}
