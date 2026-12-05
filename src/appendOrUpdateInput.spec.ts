import { beforeEach, describe, expect, it } from "vitest";
import appendOrUpdateInput from "./appendOrUpdateInput";

const inputs = (form: HTMLFormElement, name: string) =>
  Array.from(form.elements).filter(
    (element) => element instanceof HTMLInputElement && element.name === name,
  );

const input = (form: HTMLFormElement, name: string): HTMLInputElement => {
  const element = form.elements.namedItem(name);
  if (!(element instanceof HTMLInputElement))
    throw new Error(`No input named ${name}`);
  return element;
};

describe("appendOrUpdateInput", () => {
  let form: HTMLFormElement;

  beforeEach(() => {
    document.body.innerHTML = `
      <form>
        <input id="existing-id" name="existing-name" value="existing-value" />
      </form>
    `;
    form = document.forms[0];
  });

  it("appends a hidden input when none has the name", () => {
    appendOrUpdateInput({
      formElement: form,
      id: "new-id",
      name: "new-name",
      value: "new-value",
    });

    const appended = input(form, "new-name");
    expect(appended.id).toBe("new-id");
    expect(appended.type).toBe("hidden");
    expect(appended.value).toBe("new-value");
    expect(input(form, "existing-name").value).toBe("existing-value");
  });

  it("appends a new input when a non-input control shares the name", () => {
    form.insertAdjacentHTML("beforeend", `<select name="utm_source"></select>`);

    appendOrUpdateInput({
      formElement: form,
      id: "formtrack_utm_source",
      name: "utm_source",
      value: "google",
    });

    const appended = form.querySelector("input#formtrack_utm_source");
    expect(appended).toBeInstanceOf(HTMLInputElement);
    expect(appended?.getAttribute("name")).toBe("utm_source");
    expect(appended?.getAttribute("value")).toBe("google");
    expect(form.querySelector("select")?.getAttribute("value")).toBeNull();
  });

  it("updates the input that already has the name", () => {
    appendOrUpdateInput({
      formElement: form,
      id: "existing-id",
      name: "existing-name",
      value: "new-value",
    });

    expect(inputs(form, "existing-name")).toHaveLength(1);
    expect(input(form, "existing-name").value).toBe("new-value");
  });
});
