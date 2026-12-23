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
        nights: 5,
        note: "",
        excludeBudget: false,
        leg: { mode: "train", hours: 1, cost: 164, currency: "THB", overnight: false }
      },
      {
        key: "s2",
        cityId: "city:호찌민",
        nights: 5,
        note: "",
        excludeBudget: false,
        leg: { mode: null, hours: null, cost: null, currency: null, overnight: false }
      },
      {
        key: "s3",
        cityId: "city:방콕",
        nights: 5,
        note: "",
        excludeBudget: false,
        leg: { mode: null, hours: null, cost: null, currency: null, overnight: false }
      }
    ]
  };

  await ctx.store.setPlan(plan);

  const reordered = ctx.store.getPlan();
  reordered.stops = [reordered.stops[0], reordered.stops[2], reordered.stops[1]];
  await ctx.store.setPlan(reordered);

  const restored = ctx.store.getPlan();
  restored.stops = [restored.stops[0], restored.stops[2], restored.stops[1]];
  await ctx.store.setPlan(restored);

  const firstLeg = ctx.store.getPlan()?.stops?.[0]?.leg;
  if (!firstLeg || firstLeg.cost !== 164 || firstLeg.currency !== "THB") {
    errors.push("leg memory");
  }

  const twoStops = ctx.store.getPlan();
  twoStops.stops = twoStops.stops.slice(0, 2);
  await ctx.store.setPlan(twoStops);

  if (typeof ctx.store.undoPlan === "function") {
    await ctx.store.undoPlan();
  }
  if (ctx.store.getPlan()?.stops?.length !== 3) {
    errors.push("undo");
  }

  if (typeof ctx.util?.toast === "function") {
    ctx.util.toast("x", { label: "되돌리기", run() {} });
  }
  if (!document.querySelector("#banner-slot .toast button")) {
    errors.push("toast");
  }

  const pass = errors.length === 0;
  return {
    pass,
    detail: pass ? "plan-undo passed" : `errors: ${errors.join("; ")}`
  };
}
