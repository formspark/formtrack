import { afterEach, describe, expect, it } from "vitest";

describe("index", () => {
  afterEach(() => {
    document.body.innerHTML = "";
    history.replaceState(null, "", "/");
  });

  it("injects parameters into a form present when the script loads", async () => {
    history.replaceState(null, "", "/?utm_source=google");
    document.body.innerHTML = `<form data-formtrack></form>`;

    const { default: registerPoller } = await import("./index");

    expect(
      document.querySelector("#formtrack_utm_source")?.getAttribute("value"),
    ).toBe("google");
    expect(registerPoller()).toBeNull();
  });
});
