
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
    const { uid, newPassword } = req.body || {};

    if (
      typeof uid !== "string" ||
      !uid.trim() ||
      typeof newPassword !== "string" ||
      newPassword.length < 12
    ) {
      return res.status(400).json({
        success: false,
        message: "كلمة المرور يجب ألا تقل عن 12 حرفًا"
      });
    }

    const employee = await admin.auth().getUser(uid);

    if (employee.customClaims?.role !== "employee") {
      return res.status(403).json({
        success: false,
        message: "لا يمكن تغيير كلمة مرور هذا الحساب"
      });
    }

    await admin.auth().updateUser(uid, {
      password: newPassword
    });

    await admin.auth().revokeRefreshTokens(uid);

    return res.status(200).json({
      success: true,
      message: "تم تغيير كلمة مرور الموظف بنجاح"
    });

  } catch (error) {
    console.error("Reset employee password error:", error.message);

    return res.status(500).json({
      success: false,
      message: "حدث خطأ أثناء تغيير كلمة المرور"
    });
  }
}
