import { NextRequest, NextResponse } from "next/server";
import { put } from "@vercel/blob";
import { validateImageFile, safeImageKey } from "@/lib/fileValidation";
import { rateLimit, getClientIp } from "@/lib/rateLimit";

// Public: a customer attaches a photo of their tank to a consultation request.
export async function POST(request: NextRequest) {
  const limit = rateLimit(`consult-upload:${getClientIp(request.headers)}`, 12, 10 * 60 * 1000);
  if (!limit.success) return NextResponse.json({ error: "Too many uploads. Please try again later." }, { status: 429 });
  try {
    const file = (await request.formData()).get("file") as File | null;
    if (!file) return NextResponse.json({ error: "No file provided" }, { status: 400 });
    const v = await validateImageFile(file);
    if (!v.valid) return NextResponse.json({ error: v.error }, { status: 400 });
    const blob = await put(safeImageKey("consultation", file), file, { access: "public" });
    return NextResponse.json({ url: blob.url });
  } catch (e) {
    console.error("Consultation upload failed:", e);
    return NextResponse.json({ error: "Failed to upload photo" }, { status: 500 });
  }
}
