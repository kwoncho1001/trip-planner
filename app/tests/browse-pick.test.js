const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export async function run(ctx) {
  const errors = [];

  // 3. emit city:focus { cityId: "city:나트랑", source: "map" }, wait 1000 ms. MAKE SURE #pane-browse [data-spot-id] count is at least 90.
  if (ctx?.bus?.emit) {
    ctx.bus.emit('city:focus', { cityId: 'city:나트랑', source: 'map' });
  } else {
    errors.push('ctx.bus.emit is not available');
  }
  await sleep(1000);

  const spotCards = document.querySelectorAll('#pane-browse [data-spot-id]');
  if (spotCards.length < 90) {
    errors.push(`#pane-browse [data-spot-id] count < 90 (got ${spotCards.length})`);
  }

  // 4. In it, keep a reference to the card [data-spot-id="nhatrang-t3a-i-resort-hot-springs"], click its [data-pick="like"], wait 300 ms.
  const card = document.querySelector('#pane-browse [data-spot-id="nhatrang-t3a-i-resort-hot-springs"]');
  if (!card) {
    errors.push('card [data-spot-id="nhatrang-t3a-i-resort-hot-springs"] not found');
  } else {
    const likeBtn = card.querySelector('[data-pick="like"]');
    if (!likeBtn) {
      errors.push('[data-pick="like"] button not found in card');
    } else {
      likeBtn.click();
      await sleep(300);

      // 5. In it, MAKE SURE getPick("nhatrang-t3a-i-resort-hot-springs") === "like", the kept card is still isConnected, and it has class is-like.
      const pick = ctx?.store?.getPick ? ctx.store.getPick('nhatrang-t3a-i-resort-hot-springs') : null;
      if (pick !== 'like') {
        errors.push(`getPick("nhatrang-t3a-i-resort-hot-springs") expected "like", got "${pick}"`);
      }
      if (!card.isConnected) {
        errors.push('card is not isConnected');
      }
      if (!card.classList.contains('is-like')) {
        errors.push('card does not have class "is-like"');
      }
    }
  }

  const pass = errors.length === 0;
  const detail = pass ? 'browse-pick passed' : `errors: ${errors.join('; ')}`;
  return { pass, detail };
}
