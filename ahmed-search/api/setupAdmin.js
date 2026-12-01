
import admin from "./_lib/firebaseAdmin.js";
import { timingSafeEqual } from "crypto";

export default async function handler(req, res) {
    if (req.method !== "POST") {
        return res.status(405).json({
            success: false,
            message: "Method Not Allowed"
        });
    }

    try {
        const secret = req.headers["x-admin-setup-secret"];
        const expectedSecret = process.env.ADMIN_SETUP_SECRET;

        if (!secret || !expectedSecret) {
            return res.status(401).json({
                success: false,
                message: "غير مصرح"
            });
        }

        const provided = Buffer.from(secret);
        const expected = Buffer.from(expectedSecret);

        if (
            provided.length !== expected.length ||
            !timingSafeEqual(provided, expected)
        ) {
            return res.status(401).json({
                success: false,
                message: "مفتاح الإعداد غير صحيح"
            });
        }

        const email =
            `admin@${process.env.FIREBASE_PROJECT_ID}.firebaseapp.com`;

        try {
            await admin.auth().getUserByEmail(email);

            return res.status(409).json({
                success: false,
                message: "حساب المسؤول موجود بالفعل"
            });
        } catch (error) {
            if (error.code !== "auth/user-not-found") {
                throw error;
            }
        }

        const { password } = req.body || {};

        if (typeof password !== "string" || password.length < 12) {
            return res.status(400).json({
                success: false,
                message: "كلمة المرور يجب أن تكون 12 حرفًا على الأقل"
            });
        }

        const user = await admin.auth().createUser({
            email,
            password,
            displayName: "admin",
            emailVerified: true
        });

        try {
            await admin.auth().setCustomUserClaims(user.uid, {
                role: "admin"
            });
        } catch (error) {
            await admin.auth().deleteUser(user.uid);
            throw error;
        }

        return res.status(201).json({
            success: true,
            message: "تم إنشاء حساب المسؤول بنجاح"
        });

    } catch (error) {
        console.error("Admin setup error:", error);

        return res.status(500).json({
            success: false,
            message: "حدث خطأ أثناء إنشاء حساب المسؤول"
        });
    }
}
