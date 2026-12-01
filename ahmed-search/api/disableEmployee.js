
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
    const { uid } = req.body || {};

    if (typeof uid !== "string" || !uid.trim()) {
      return res.status(400).json({
        success: false,
        message: "بيانات الموظف غير صحيحة"
      });
    }

    const employee = await admin.auth().getUser(uid);

    if (
      employee.customClaims?.role !== "employee"
    ) {
      return res.status(403).json({
        success: false,
        message: "لا يمكن تعطيل هذا الحساب"
      });
    }

    await admin.auth().updateUser(uid, {
      disabled: true
    });

    await admin.auth().revokeRefreshTokens(uid);

    return res.status(200).json({
      success: true,
      message: "تم تعطيل حساب الموظف بنجاح"
    });

  } catch (error) {
    console.error("Disable employee error:", error.message);

    return res.status(500).json({
      success: false,
      message: "حدث خطأ أثناء تعطيل الحساب"
    });
  }
}
