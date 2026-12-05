import { describe, expect, it } from "vitest";
import { derivedRelPath, resolveUploadPath } from "@/lib/storage";

describe("storage paths", () => {
  it("derives display/thumb paths from originals", () => {
    expect(derivedRelPath("thumbs", "originals/2027/abc.heic")).toBe(
      "thumbs/2027/abc.webp",
    );
  });

  it("blocks path traversal", () => {
    expect(resolveUploadPath("../etc/passwd")).toBeNull();
    expect(resolveUploadPath("/etc/passwd")).toBeNull();
    expect(resolveUploadPath("thumbs/2027/abc.webp")).not.toBeNull();
  });
});
