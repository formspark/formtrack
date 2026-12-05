import appendOrUpdateInput from "./appendOrUpdateInput";

const PARAMETER_NAMES = [
  "ref",
  "referrer",
  "utm_campaign",
  "utm_content",
  "utm_medium",
  "utm_source",
  "utm_term",
];

const FORM_ATTRIBUTE = "data-formtrack";
const CUSTOM_PARAMETERS_ATTRIBUTE = "data-formtrack-params";

const ID_PREFIX = "formtrack_";

const POLL_INTERVAL = 5 * 1000;

const customParameterNames = (formElement: HTMLFormElement): string[] =>
  (formElement.getAttribute(CUSTOM_PARAMETERS_ATTRIBUTE) ?? "")
    .split(",")
    .map((name) => name.trim())
    .filter((name) => name.length > 0);

const registerPoller = () => {
  if (typeof document !== "undefined" && !window.__FORMTRACK_POLLER__) {
    window.__FORMTRACK_POLLER__ = true;

    const poll = () => {
      const searchParameters = new URLSearchParams(window.location.search);
      const forms = Array.from(document.forms).filter((form) =>
        form.hasAttribute(FORM_ATTRIBUTE),
      );

      forms.forEach((formElement) => {
        const names = [
          ...PARAMETER_NAMES,
          ...customParameterNames(formElement),
        ];
        names.forEach((name) => {
          const value = searchParameters.get(name);
          if (value) {
            appendOrUpdateInput({
              formElement,
              id: `${ID_PREFIX}${name}`,
              name,
              value,
            });
          }
        });
      });
    };

    poll();
    const intervalId = setInterval(poll, POLL_INTERVAL);

    return {
      unregister: () => {
        window.__FORMTRACK_POLLER__ = false;
        clearInterval(intervalId);
      },
    };
  }
  return null;
};

export default registerPoller;
