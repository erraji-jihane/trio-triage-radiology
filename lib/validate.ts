// Checks what the two API routes receive before it reaches the automations, which write it to the
// hospital sheet and put it in alerts. Returns only the known fields

type Result = { value: Record<string, string | number>; error?: undefined } | { value?: undefined; error: string };

const MAX_IMAGE = 45_000; // the scan page compresses to this, so it fits one sheet cell

function text(body: Record<string, unknown>, key: string, max: number, required = false) {
  const raw = body[key];
  const value = typeof raw === "string" ? raw.trim() : "";
  if (required && !value) throw new Error(`${key} is required`);
  if (value.length > max) throw new Error(`${key} is too long`);
  return value;
}

function check(body: unknown, read: (b: Record<string, unknown>) => Record<string, string | number>): Result {
  if (typeof body !== "object" || body === null || Array.isArray(body)) return { error: "Expected an object" };
  try {
    return { value: read(body as Record<string, unknown>) };
  } catch (err) {
    return { error: (err as Error).message };
  }
}

export const readEntry = (body: unknown) =>
  check(body, (b) => ({
    name: text(b, "fullName", 120),
    cin: text(b, "cin", 30),
    symptoms: text(b, "symptoms", 2000, true),
    arrival_mode: text(b, "arrivalMode", 40, true),
  }));

export const readScan = (body: unknown) =>
  check(body, (b) => {
    const image = text(b, "image_b64", MAX_IMAGE, true);
    if (!/^[A-Za-z0-9+/]+={0,2}$/.test(image)) throw new Error("image_b64 isn't base64");
    const urgency = Number(b.original_urgency ?? 0);
    return {
      patient_id: text(b, "patient_id", 60, true),
      name: text(b, "name", 120),
      scan_type: text(b, "scan_type", 40),
      scan_region: text(b, "scan_region", 60),
      original_symptoms: text(b, "original_symptoms", 2000),
      original_urgency: Number.isFinite(urgency) ? Math.min(100, Math.max(0, urgency)) : 0,
      room_id: text(b, "room_id", 60),
      assigned_doctor: text(b, "assigned_doctor", 120),
      image_b64: image,
    };
  });
