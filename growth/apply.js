const form = document.querySelector("#application"),
  message = document.querySelector("#message"),
  box = document.querySelector("#questions");
const endpoint = "/api/growth";
const make = (tag, text = "") =>
  Object.assign(document.createElement(tag), { textContent: text });
async function start() {
  const response = await fetch(endpoint);
  if (!response.ok) throw Error();
  const { fields, version } = await response.json();
  const id = crypto.randomUUID();
  for (const [name, title, type, mode] of fields) {
    if (name === "first" || name === "type")
      box.append(
        make("h2", name === "first" ? "Your contact details" : "Your business"),
      );
    if (mode === "multiple") {
      const group = make("fieldset");
      group.append(make("legend", title));
      const checks = type.map((value) => {
        const label = make("label", value);
        const input = Object.assign(make("input"), {
          type: "checkbox",
          value,
          name,
        });
        label.prepend(input);
        group.append(label);
        return input;
      });
      group.onchange = ({ target }) => {
        if (target.checked)
          for (const check of checks)
            if (
              check !== target &&
              (type.slice(-2).includes(target.value) ||
                type.slice(-2).includes(check.value))
            )
              check.checked = false;
        checks[0].required = !checks.some((c) => c.checked);
      };
      checks[0].required = true;
      box.append(group);
      continue;
    }
    const label = make("label", title);
    const control = make(
      Array.isArray(type)
        ? "select"
        : type === "textarea"
          ? "textarea"
          : "input",
    );
    control.name = name;
    control.required = type !== "url";
    if (mode) control.autocomplete = mode;
    if (Array.isArray(type)) {
      control.add(new Option("Please select", ""));
      for (const value of type) control.add(new Option(value, value));
    } else {
      if (type !== "textarea")
        control.type = type === "currency" ? "text" : type;
      control.maxLength =
        { currency: 3, textarea: 2000, url: 512, email: 254 }[type] || 120;
      if (type === "currency") {
        control.value = "GBP";
        control.pattern = "[A-Za-z]{3}";
      }
      if (type === "url") control.placeholder = "https://";
      if (type === "tel") control.placeholder = "+44 20 7946 0123";
    }
    if (type === "checkbox") label.prepend(control);
    else label.append(control);
    box.append(label);
  }
  const button = form.querySelector("button");
  form.onsubmit = async (event) => {
    event.preventDefault();
    if (button.disabled) return;
    button.disabled = true;
    message.textContent = "Submitting…";
    const data = new FormData(form);
    const body = {
      ...Object.fromEntries(data),
      version,
      id,
      systems: data.getAll("systems"),
      permission: data.has("permission"),
    };
    try {
      const result = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const payload = await result.json();
      if (result.ok && payload.ok === true) {
        location.replace("/growth/thank-you");
        return;
      }
      message.textContent =
        payload.error || "Unable to save. Please try again.";
    } catch {
      message.textContent =
        "We could not confirm receipt. Please check your connection and retry this form.";
    }
    button.disabled = false;
  };
  message.textContent = "";
  form.hidden = false;
}
start().catch(
  () =>
    (message.textContent =
      "Unable to load the questionnaire. Please refresh this page to try again."),
);
