
import admin from "firebase-admin";

if (!admin.apps.length) {
    admin.initializeApp({
        credential: admin.credential.cert({
            projectId: process.env.FIREBASE_PROJECT_ID,
            clientEmail: process.env.client_email,
            privateKey: process.env.private_key?.replace(/\\n/g, "\n"),
        }),
    });
}

export default admin;
