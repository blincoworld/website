// No network or storage. All currency arithmetic is in pence.
const calculator = document.querySelector(".calculator");
const inputs = Array.from(calculator.querySelectorAll("input"));
const results = document.getElementById("results");
const error = document.getElementById("calc-error");
const currency = new Intl.NumberFormat("en-GB", {
  style: "currency",
  currency: "GBP",
});
const percentage = new Intl.NumberFormat("en-GB", { maximumFractionDigits: 2 });
const money = (pence) => currency.format(pence / 100).replace(/\.00$/, "");
function calculate() {
  let message = "";
  for (const input of inputs) {
    const valid = input.validity.valid && !/[eE]/.test(input.value);
    input.setAttribute("aria-invalid", String(!valid));
    if (!valid && !message)
      message =
        input.id === "bookings"
          ? "Enter a whole number of bookings from 0 to 10,000."
          : "Enter " +
            (input.id === "annual" ? "annual revenue" : "average spend") +
            " between £0.01 and £" +
            Number(input.max).toLocaleString("en-GB") +
            ", with up to two decimal places.";
  }
  error.textContent = message;
  results.hidden = Boolean(message);
  if (message) return;
  const [annual, spend, bookings] = inputs.map((el) => el.valueAsNumber);
  const base = Math.round(annual * 100);
  const extra = Math.round(spend * 100) * bookings * 48;
  const total = base + extra;
  const increase = (100 * extra) / base;
  const values = {
    monthly: money(extra / 12),
    extra: money(extra),
    current: money(base),
    potential: money(total),
    increase:
      increase > 0 && increase < 0.005
        ? "<0.01%"
        : percentage.format(increase) + "%",
  };
  for (const [id, value] of Object.entries(values))
    document.getElementById(id).textContent = value;
  calculator.querySelector("meter").value = base / total;
}
calculator.addEventListener("input", calculate);
calculate();
calculator.hidden = false;
