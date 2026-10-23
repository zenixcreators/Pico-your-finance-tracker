import { parseDeepLink } from "../useDeepLinking";
import { APP_SCHEME } from "@/config/appIdentity";

describe("Phase 3: Deep Link Parser Rules", () => {
  test("parses pico://edit/<id> correctly", () => {
    const link = parseDeepLink(`${APP_SCHEME}://edit/tx-12345`);
    expect(link).toEqual({
      type: "edit",
      transactionId: "tx-12345",
    });
  });

  test("parses pico://review correctly", () => {
    const link = parseDeepLink(`${APP_SCHEME}://review`);
    expect(link).toEqual({
      type: "review",
    });
  });

  test("parses legacy/add URL without false positive when ID contains 'add'", () => {
    const linkAdd = parseDeepLink(`${APP_SCHEME}://add`);
    expect(linkAdd).toEqual({ type: "add" });

    const linkEditWithAddInId = parseDeepLink(`${APP_SCHEME}://edit/tx-add-item-99`);
    expect(linkEditWithAddInId).toEqual({
      type: "edit",
      transactionId: "tx-add-item-99",
    });
  });

  test("ignores invalid or unknown schemes/paths", () => {
    expect(parseDeepLink("https://google.com")).toBeNull();
    expect(parseDeepLink("pico://unknown_route")).toBeNull();
    expect(parseDeepLink("moneyos://edit/123")).toBeNull(); // Wrong scheme moneyos
  });
});
