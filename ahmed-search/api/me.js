
import { requireAuth } from "./_lib/auth.js";

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");

  if (req.method !== "GET") {
    return res.status(405).json({
      success: false,
      message: "Method Not Allowed"
    });
  }

  const user = await requireAuth(req, res);

  if (!user) return;

  return res.status(200).json({
    success: true,
    username: user.name || user.email?.split("@")[0],
    role: user.role || "employee"
  });
}
