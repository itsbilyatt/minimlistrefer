import { expect, it } from "vitest";
import { base64ToBytes, bytesToBase64, formatSize, MAX_RESUME_BYTES, validateResume } from "./resume-file";
it("accepts PDF, DOC and DOCX up to 2 MB, in any letter case", () => {
  expect(validateResume({ name: "cv.pdf", size: 1000 })).toBeUndefined();
  expect(validateResume({ name: "CV.DOCX", size: MAX_RESUME_BYTES })).toBeUndefined();
  expect(validateResume({ name: "cv.doc", size: 1 })).toBeUndefined();
});
it("rejects other types, empty files and files over 2 MB", () => {
  expect(validateResume({ name: "cv.exe", size: 10 })).toMatch(/PDF, DOC or DOCX/);
  expect(validateResume({ name: "cv.pdf.exe", size: 10 })).toMatch(/PDF, DOC or DOCX/);
  expect(validateResume({ name: "cv.pdf", size: 0 })).toMatch(/empty/);
  expect(validateResume({ name: "cv.pdf", size: MAX_RESUME_BYTES + 1 })).toMatch(/limit is 2 MB/);
});
it("round-trips bytes through base64, including a file larger than one encoding chunk", () => {
  const bytes = Uint8Array.from({ length: 100_000 }, (_, i) => i % 256);
  expect(base64ToBytes(bytesToBase64(bytes))).toEqual(bytes);
});
it("formats sizes", () => {
  expect(formatSize(100)).toBe("1 KB");
  expect(formatSize(1536 * 1024)).toBe("1.5 MB");
});
