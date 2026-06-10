import { describe, expect, it } from "vitest";
import {
  belgianVatToParticipantId,
  isDerivedFromVat,
  normalizeBelgianEnterpriseNumber,
  parseParticipantId,
  resolveParticipant,
} from "../src/participant-id.js";

describe("normalizeBelgianEnterpriseNumber", () => {
  it("strips BE prefix, dots and spaces", () => {
    expect(normalizeBelgianEnterpriseNumber("BE 1028.386.674")).toBe("1028386674");
  });
  it("left-pads a 9-digit number", () => {
    expect(normalizeBelgianEnterpriseNumber("123456789")).toBe("0123456789");
  });
  it("rejects non-numeric or wrong-length input", () => {
    expect(normalizeBelgianEnterpriseNumber("ABC")).toBe("");
    expect(normalizeBelgianEnterpriseNumber("12345")).toBe("");
    expect(normalizeBelgianEnterpriseNumber("")).toBe("");
  });
});

describe("belgianVatToParticipantId", () => {
  it("produces a 0208 participant id", () => {
    expect(belgianVatToParticipantId("BE1028386674")).toBe("0208:1028386674");
  });
  it("returns empty for invalid VAT", () => {
    expect(belgianVatToParticipantId("nope")).toBe("");
  });
});

describe("parseParticipantId", () => {
  it("splits scheme and value", () => {
    expect(parseParticipantId("0208:1028386674")).toEqual({ scheme: "0208", value: "1028386674" });
  });
  it("returns null for malformed input", () => {
    expect(parseParticipantId("1028386674")).toBeNull();
    expect(parseParticipantId(null)).toBeNull();
  });
});

describe("resolveParticipant", () => {
  it("prefers explicit participantId over derived", () => {
    expect(resolveParticipant({ participantId: "9925:BE0123", vatNumber: "BE1028386674" })).toEqual({
      scheme: "9925",
      value: "BE0123",
    });
  });
  it("falls back to deriving from Belgian VAT", () => {
    expect(resolveParticipant({ vatNumber: "BE1028386674" })).toEqual({ scheme: "0208", value: "1028386674" });
  });
  it("returns null when nothing resolves", () => {
    expect(resolveParticipant({})).toBeNull();
  });
});

describe("isDerivedFromVat", () => {
  it("true when id matches derived value", () => {
    expect(isDerivedFromVat("0208:1028386674", "BE1028386674")).toBe(true);
  });
  it("false when id was set independently", () => {
    expect(isDerivedFromVat("9925:custom", "BE1028386674")).toBe(false);
  });
});
