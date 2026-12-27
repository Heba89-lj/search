
import crypto from "crypto";

const BOOKING_SHEET_ID = process.env.BOOKING_SHEET_ID;
const SERVICE_EMAIL = process.env.CLIENT_EMAIL;
const PRIVATE_KEY = process.env.RESERVATION_API_KEY;

async function getGoogleAccessToken() {
  const privateKey = PRIVATE_KEY.replace(/\\n/g, "\n");
  const now = Math.floor(Date.now() / 1000);

  const header = {
    alg: "RS256",
    typ: "JWT"
  };

  const payload = {
    iss: SERVICE_EMAIL,
    scope: "https://www.googleapis.com/auth/spreadsheets.readonly",
    aud: "https://oauth2.googleapis.com/token",
    iat: now,
    exp: now + 3600
  };

  const base64url = value =>
    Buffer.from(JSON.stringify(value)).toString("base64url");

  const unsigned = base64url(header) + "." + base64url(payload);

  const signature = crypto
    .sign("RSA-SHA256", Buffer.from(unsigned), privateKey)
    .toString("base64url");

  const assertion = unsigned + "." + signature;

  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded"
    },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion
    })
  });

  const data = await response.json();

  if (!response.ok || !data.access_token) {
    throw new Error("تعذر الحصول على صلاحية Google");
  }

  return data.access_token;
}

async function readBookingSheet(token) {
  const url =
    `https://sheets.googleapis.com/v4/spreadsheets/${BOOKING_SHEET_ID}/values/${encodeURIComponent("Sheet1!A:H")}`;

  const response = await fetch(url, {
    headers: {
      Authorization: `Bearer ${token}`
    }
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error("تعذر قراءة شيت الحجوزات");
  }

  return data.values?.slice(1) || [];
}

function normalizeDate(value) {
  if (value === undefined || value === null || value === "") {
    return "";
  }

  if (!isNaN(Number(value))) {
    const date = new Date(
      Date.UTC(1899, 11, 30) + Number(value) * 86400000
    );

    return date.toISOString().slice(0, 10);
  }

  const str = String(value).trim();

  const match = str.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/);

  if (match) {
    return `${match[1]}-${String(match[2]).padStart(2, "0")}-${String(match[3]).padStart(2, "0")}`;
  }

  return str;
}

export default async function handler(req, res) {
  if (req.method !== "GET") {
    return res.status(405).json({
      status: "error",
      message: "Method Not Allowed"
    });
  }

  try {
    if (!BOOKING_SHEET_ID || !SERVICE_EMAIL || !PRIVATE_KEY) {
      throw new Error("إعدادات الاتصال غير مكتملة");
    }

    const token = await getGoogleAccessToken();
    const rows = await readBookingSheet(token);

    const results = rows.map(row => ({
      roleNo: String(row[0] || ""),
      nationalId: String(row[1] || ""),
      phone: String(row[2] || ""),
      date: normalizeDate(row[3]),
      status: String(row[4] || ""),
      inspNo: String(row[5] || ""),
      reqType: String(row[6] || ""),
      servType: String(row[7] || "")
    }));

    return res.status(200).json({
      status: "success",
      data: results
    });

  } catch (error) {
    console.error("Search reservations API error:", error);

    return res.status(500).json({
      status: "error",
      message: error.message || "حدث خطأ أثناء قراءة الحجوزات"
    });
  }
}
