
import admin from "./_lib/firebaseAdmin.js";
import { requireAdmin } from "./_lib/auth.js";

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");

  if (req.method !== "GET") {
    return res.status(405).json({
      success: false,
      message: "Method Not Allowed"
    });
  }

  const adminUser = await requireAdmin(req, res);
  if (!adminUser) return;

  try {
    const result = await admin.auth().listUsers(1000);

    const employees = result.users
      .filter(user => user.customClaims?.role === "employee")
      .map(user => ({
        uid: user.uid,
        username: user.displayName || user.email?.split("@")[0],
        disabled: user.disabled
      }));

    return res.status(200).json({
      success: true,
      employees
    });

  } catch (error) {
    console.error("List employees error:", error.message);

    return res.status(500).json({
      success: false,
      message: "تعذر تحميل حسابات الموظفين"
    });
  }
}
