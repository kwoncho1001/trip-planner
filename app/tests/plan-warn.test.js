export async function run(ctx) {
  const errors = [];

  if (!ctx?.store?.setPlan) {
    return { pass: false, detail: "ctx.store.setPlan is not a function" };
  }

  // 1. setPlan with city:프놈펜 8 nights and city:나트랑 2 nights (arrives 1/19, after the fixed 1/18)
  const planBad = {
    version: 1,
    startDate: "2027-01-11",
    budget: { dailyMiscKRW: 5000, mealsPerDay: 3 },
    stops: [
      {
        key: "s1",
        cityId: "city:프놈펜",
        nights: 8,
        note: "",
        excludeBudget: false,
        leg: { mode: null, hours: null, cost: null, currency: null, overnight: false }
      },
      {
        key: "s2",
        cityId: "city:나트랑",
        nights: 2,
        note: "",
        excludeBudget: false,
        leg: { mode: null, hours: null, cost: null, currency: null, overnight: false }
      }
    ]
  };

  await ctx.store.setPlan(planBad);
  await new Promise((r) => setTimeout(r, 500));

  const warnElBad = document.querySelector('[data-warn="nhatrang"]');
  if (!warnElBad) {
    errors.push('[data-warn="nhatrang"] element not found');
  } else if (!warnElBad.classList.contains("is-bad")) {
    errors.push(`[data-warn="nhatrang"] expected to have class "is-bad", classList="${warnElBad.className}"`);
  }

  // 2. setPlan with city:프놈펜 7 nights and city:나트랑 2 nights (arrives 1/18)
  const planOk = {
    version: 1,
    startDate: "2027-01-11",
    budget: { dailyMiscKRW: 5000, mealsPerDay: 3 },
    stops: [
      {
        key: "s1",
        cityId: "city:프놈펜",
        nights: 7,
        note: "",
        excludeBudget: false,
        leg: { mode: null, hours: null, cost: null, currency: null, overnight: false }
      },
      {
        key: "s2",
        cityId: "city:나트랑",
        nights: 2,
        note: "",
        excludeBudget: false,
        leg: { mode: null, hours: null, cost: null, currency: null, overnight: false }
      }
    ]
  };

  await ctx.store.setPlan(planOk);
  await new Promise((r) => setTimeout(r, 500));

  const warnElOk = document.querySelector('[data-warn="nhatrang"]');
  if (!warnElOk) {
    if (warnElBad) {
      errors.push('[data-warn="nhatrang"] element not found after second setPlan');
    }
  } else if (!warnElOk.classList.contains("is-ok")) {
    errors.push(`[data-warn="nhatrang"] expected to have class "is-ok", classList="${warnElOk.className}"`);
  }

  const pass = errors.length === 0;
  return {
    pass,
    detail: pass ? "plan-warn passed" : `errors: ${errors.join("; ")}`
  };
}
