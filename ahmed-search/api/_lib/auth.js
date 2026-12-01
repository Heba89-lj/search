
import admin from "./firebaseAdmin.js";

export async function requireAuth(req, res) {
    const cookies = req.headers.cookie || "";

    const sessionCookie = cookies
        .split(";")
        .map(cookie => cookie.trim())
        .find(cookie => cookie.startsWith("session="))
        ?.slice("session=".length);

    if (!sessionCookie) {
        res.status(401).json({
            success: false,
            message: "يجب تسجيل الدخول أولاً"
        });
        return null;
    }

    try {
        const decoded = await admin.auth().verifySessionCookie(
            sessionCookie,
            true
        );

        return decoded;
    } catch (error) {
        res.status(401).json({
            success: false,
            message: "انتهت الجلسة، سجّل الدخول مرة أخرى"
        });
        return null;
    }
}

export async function requireAdmin(req, res) {
    const user = await requireAuth(req, res);

    if (!user) return null;

    if (user.role !== "admin") {
        res.status(403).json({
            success: false,
            message: "غير مسموح لك بتنفيذ هذه العملية"
        });
        return null;
    }

    return user;
}
