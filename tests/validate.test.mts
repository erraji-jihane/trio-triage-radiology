import { test } from "node:test";
import assert from "node:assert/strict";
import { readEntry, readScan } from "../lib/validate.ts";

const entry = { fullName: "A", cin: "B1", symptoms: "chest pain", arrivalMode: "walk-in" };

test("an intake keeps only the known fields", () => {
  assert.deepEqual(readEntry({ ...entry, extra: "x" }).value, { name: "A", cin: "B1", symptoms: "chest pain", arrival_mode: "walk-in" });
});

test("an intake without symptoms, or far too long, is refused", () => {
  assert.ok(readEntry({ ...entry, symptoms: " " }).error);
  assert.ok(readEntry({ ...entry, symptoms: "x".repeat(2001) }).error);
  assert.ok(readEntry(null).error);
  assert.ok(readEntry([]).error);
});

test("a scan needs a patient and a base64 image", () => {
  const scan = { patient_id: "web-1", image_b64: "aGVsbG8=", original_urgency: 500 };
  assert.equal(readScan(scan).value?.original_urgency, 100);
  assert.ok(readScan({ ...scan, image_b64: '"><img src=x onerror=alert(1)>' }).error);
  assert.ok(readScan({ ...scan, patient_id: "" }).error);
});
