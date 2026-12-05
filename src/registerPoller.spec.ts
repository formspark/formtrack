import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import registerPoller from "./registerPoller";

const visit = (search: string, body = `<form data-formtrack></form>`) => {
  history.replaceState(null, "", `/${search}`);
  document.body.innerHTML = body;
};

const injected = (form: HTMLFormElement = document.forms[0]) =>
  Object.fromEntries(
    Array.from(form.querySelectorAll("input[id^='formtrack_']"), (element) => [
      element.getAttribute("name"),
      element.getAttribute("value"),
    ]),
  );

describe("registerPoller", () => {
  let poller: ReturnType<typeof registerPoller> = null;

  beforeEach(() => {
    window.__FORMTRACK_POLLER__ = undefined;
  });

  afterEach(() => {
    poller?.unregister();
    poller = null;
    vi.useRealTimers();
    window.__FORMTRACK_POLLER__ = undefined;
    document.body.innerHTML = "";
    history.replaceState(null, "", "/");
  });

  describe("registration", () => {
    it("does not register when window.__FORMTRACK_POLLER__ is truthy", () => {
      window.__FORMTRACK_POLLER__ = true;
      expect(registerPoller()).toBeNull();
    });

    it("registers when window.__FORMTRACK_POLLER__ is falsy", () => {
      poller = registerPoller();
      expect(poller).not.toBeNull();
    });

    it("registers only once", () => {
      poller = registerPoller();
      expect(poller).not.toBeNull();
      expect(registerPoller()).toBeNull();
    });
  });

  describe("parameters", () => {
    it("injects every supported parameter from the URL", () => {
      visit(
        "?ref=ph&referrer=hn&utm_campaign=spring&utm_content=banner&utm_medium=cpc&utm_source=google&utm_term=shoes",
      );
      poller = registerPoller();
      expect(injected()).toEqual({
        ref: "ph",
        referrer: "hn",
        utm_campaign: "spring",
        utm_content: "banner",
        utm_medium: "cpc",
        utm_source: "google",
        utm_term: "shoes",
      });
      expect(
        document.querySelector("#formtrack_utm_source")?.getAttribute("type"),
      ).toBe("hidden");
    });

    it("injects only the parameters present in the URL", () => {
      visit("?utm_source=google&unrelated=x");
      poller = registerPoller();
      expect(injected()).toEqual({ utm_source: "google" });
    });

    it("does nothing when the URL has no matching parameters", () => {
      visit("");
      poller = registerPoller();
      expect(document.forms[0].children).toHaveLength(0);
    });

    it("skips parameters whose URL value is the empty string", () => {
      visit("?utm_source=");
      poller = registerPoller();
      expect(injected()).toEqual({});
    });

    it("decodes URL-encoded parameter values", () => {
      visit("?utm_term=running+shoes&utm_source=a%26b");
      poller = registerPoller();
      expect(injected()).toEqual({
        utm_term: "running shoes",
        utm_source: "a&b",
      });
    });

    it("injects custom parameters listed in data-formtrack-params", () => {
      visit(
        "?affiliate=alice&promo=spring",
        `<form data-formtrack data-formtrack-params="affiliate, promo"></form>`,
      );
      poller = registerPoller();
      expect(injected()).toEqual({ affiliate: "alice", promo: "spring" });
    });

    it("trims whitespace and skips empty entries in data-formtrack-params", () => {
      visit(
        "?affiliate=alice&promo=spring",
        `<form data-formtrack data-formtrack-params="  affiliate ,, promo ,  "></form>`,
      );
      poller = registerPoller();
      expect(injected()).toEqual({ affiliate: "alice", promo: "spring" });
    });
  });

  describe("forms", () => {
    it("ignores forms without the data-formtrack attribute", () => {
      visit("?utm_source=google", `<form id="other"></form>`);
      poller = registerPoller();
      expect(injected()).toEqual({});
    });

    it("injects into every form on the page independently", () => {
      visit(
        "?utm_source=google",
        `<form data-formtrack></form><form data-formtrack></form>`,
      );
      poller = registerPoller();
      const [first, second] = Array.from(document.forms);
      expect(injected(first)).toEqual({ utm_source: "google" });
      expect(injected(second)).toEqual({ utm_source: "google" });
    });
  });

  describe("polling", () => {
    beforeEach(() => {
      vi.useFakeTimers();
    });

    it("picks up a form that is added to the DOM after registration", () => {
      visit("?utm_source=google", "");
      poller = registerPoller();

      document.body.innerHTML = `<form data-formtrack></form>`;
      vi.advanceTimersByTime(5_000);

      expect(injected()).toEqual({ utm_source: "google" });
    });

    it("updates existing inputs rather than duplicating them", () => {
      visit("?utm_source=google");
      poller = registerPoller();

      history.replaceState(null, "", "/?utm_source=bing");
      vi.advanceTimersByTime(5_000);

      expect(
        document.forms[0].querySelectorAll("#formtrack_utm_source"),
      ).toHaveLength(1);
      expect(injected()).toEqual({ utm_source: "bing" });
    });

    it("stops polling after unregister", () => {
      visit("?utm_source=google", "");
      poller = registerPoller();
      poller?.unregister();

      document.body.innerHTML = `<form data-formtrack></form>`;
      vi.advanceTimersByTime(60_000);

      expect(injected()).toEqual({});
    });
  });
});
