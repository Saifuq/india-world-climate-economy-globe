import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json({
    status: "ok",
    platform: "India & World Climate, Economy, Resources & Prediction Globe",
    author: "Mohammed Saifuddin Farooqui",
    portfolio: "https://saifuddin.carrd.co/",
    timestamp: new Date().toISOString(),
  });
}
