import { NextResponse } from "next/server";
import { readEntry } from "../../../lib/validate";

// Set in .env.local (dev) or the Vercel project settings (prod). Never commit it:
// anyone with this URL can trigger the triage automation and its alerts.
const WEBHOOK_URL = process.env.TRIO_WEBHOOK_URL;

export async function POST(request: Request) {
  if (!WEBHOOK_URL) {
    console.error("TRIO_WEBHOOK_URL is not set");
    return NextResponse.json({ error: "Server is not configured" }, { status: 500 });
  }

  try {
    const { value, error } = readEntry(await request.json().catch(() => null));
    if (error !== undefined) return NextResponse.json({ error }, { status: 400 });

    const response = await fetch(WEBHOOK_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(value),
    });

    // fetch only throws on network errors, so a 4xx/5xx from the automation
    // must be checked explicitly or the form would report a false success.
    if (!response.ok) {
      console.error(`Webhook responded with ${response.status}`);
      return NextResponse.json({ error: "Failed to submit" }, { status: 502 });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Webhook trigger failed:", error);
    return NextResponse.json(
      { error: "Failed to submit" },
      { status: 500 }
    );
  }
}
