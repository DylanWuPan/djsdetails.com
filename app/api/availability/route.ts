import { NextResponse } from "next/server";
import { getAvailability } from "@/lib/google-calendar";

export async function GET() {
  try {
    return NextResponse.json(await getAvailability());
  } catch (error) {
    console.error(error);
    return NextResponse.json({ configured: false, windows: [], busy: [], booked: {} });
  }
}
