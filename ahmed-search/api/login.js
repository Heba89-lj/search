
import admin from "./_lib/firebaseAdmin.js";

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");

  if (req.method !== "POST") {
    return res.status(405).json({
      success: false,
      message: "Method Not Allowed"
    });
  }

  try {
    const { username, password } = req.body || {};

    if (
      typeof username !== "string" ||
      typeof password !== "string" ||
      !/^[a-zA-Z0-9._-]{3,30}$/.test(username.trim()) ||
      password.length < 1
    ) {
      return res.status(400).json({
        success: false,
        message: "أدخل اسم المستخدم وكلمة المرور بشكل صحيح"
      });
    }

    const projectId = process.env.FIREBASE_PROJECT_ID;
    const apiKey = process.env.FIREBASE_API_KEY;

    if (!projectId || !apiKey) {
      throw new Error("Missing Firebase configuration");
    }

    const email =
      `${username.trim().toLowerCase()}@${projectId}.firebaseapp.com`;

    const firebaseResponse = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${apiKey}`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          email,
          password,
          returnSecureToken: true
        })
      }
    );

    const firebaseData = await firebaseResponse.json();

    if (!firebaseResponse.ok || !firebaseData.idToken) {
      return res.status(401).json({
        success: false,
        message: "اسم المستخدم أو كلمة المرور غير صحيحة"
      });
    }

    const decoded = await admin.auth().verifyIdToken(
      firebaseData.idToken
    );

    const role = decoded.role;

    let redirectUrl;

    if (role === "admin") {
      redirectUrl = "/admin.html";
    } else if (role === "employee") {
      redirectUrl = "/home.html";
    } else {
      return res.status(403).json({
        success: false,
        message: "الحساب ليس لديه صلاحية دخول"
      });
    }

    const expiresIn = 5 * 24 * 60 * 60 * 1000;

    const sessionCookie = await admin.auth().createSessionCookie(
      firebaseData.idToken,
      { expiresIn }
    );

    res.setHeader(
      "Set-Cookie",
      `session=${sessionCookie}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=${expiresIn / 1000}`
    );

    return res.status(200).json({
      success: true,
      message: "تم تسجيل الدخول بنجاح",
      redirectUrl
    });

  } catch (error) {
    console.error("Login error:", error.message);

    return res.status(500).json({
      success: false,
      message: "حدث خطأ أثناء تسجيل الدخول"
    });
  }
}

