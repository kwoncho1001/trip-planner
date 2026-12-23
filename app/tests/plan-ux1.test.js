export async function run(ctx) {
  const errors = [];

  if (!ctx?.store?.setPlan) {
    return { pass: false, detail: "ctx.store.setPlan is not a function" };
  }

  const plan = {
    version: 1,
    startDate: "2027-01-11",
    budget: { dailyMiscKRW: 5000, mealsPerDay: 3 },
    stops: [
      {
        key: "s1",
        cityId: "city:프놈펜",
        nights: 1,
        note: "",
        excludeBudget: false,
        leg: { mode: null, hours: null, cost: null, currency: null, overnight: false }
      },
      {
        key: "s2",
        cityId: "city:호찌민",
        nights: 1,
        note: "",
        excludeBudget: false,
        leg: { mode: null, hours: null, cost: null, currency: null, overnight: false }
      },
      {
        key: "s3",
        cityId: "city:나트랑",
        nights: 1,
        note: "",
        excludeBudget: false,
        leg: { mode: null, hours: null, cost: null, currency: null, overnight: false }
      }
    ]
  };

  await ctx.store.setPlan(plan);
  await new Promise((r) => setTimeout(r, 100));

  const modeSelect = document.querySelector("#pane-plan .leg-mode-select");
  if (!modeSelect || modeSelect.options.length !== 8) {
    errors.push("mode options");
  }

  const currSelect = document.querySelector("#pane-plan .leg-curr-select");
  if (!currSelect || currSelect.options.length !== 10) {
    errors.push("currency options");
  }

  for (let i = 0; i < 2; i++) {
    const reqBtn = document.querySelector(".btn-request-transport");
    if (reqBtn) {
      reqBtn.click();
    }
    await new Promise((r) => setTimeout(r, 50));
  }

  const updatedPlan = ctx.store.getPlan();
  const openTransport = (updatedPlan.requests || []).filter(
    (r) => r && r.type === "transport" && r.status === "open"
  );
  if (openTransport.length > 1) {
    errors.push("duplicate request");
  }

  const statusEl = document.querySelector(".plan-request-status");
  if (!statusEl || !statusEl.textContent.includes("교통편 조사 요청됨")) {
    errors.push("request status");
  }

  const ntWarnEl = document.querySelector('[data-warn="nhatrang"]');
  if (!ntWarnEl || !ntWarnEl.textContent.includes("남음")) {
    errors.push("nhatrang days");
  }

  const returnWarnEl = document.querySelector('[data-warn="return"]');
  if (!returnWarnEl || !returnWarnEl.textContent.includes("남음")) {
    errors.push("return days");
  }

  const pass = errors.length === 0;
  return {
    pass,
    detail: pass ? "plan-ux1 passed" : errors.join(", ")
  };
}
