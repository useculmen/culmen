const frame = () => new Promise(requestAnimationFrame);

export const heightsAfter = async (element: HTMLElement, act: () => Promise<void>) => {
  const heights = [element.getBoundingClientRect().height];
  let watching = true;
  const watch = (async () => {
    while (watching) {
      await frame();
      heights.push(element.getBoundingClientRect().height);
    }
  })();
  await act();
  await frame();
  await Promise.all(
    element.getAnimations({ subtree: true }).map(({ finished }) => finished.catch(() => {})),
  );
  await frame();
  await frame();
  watching = false;
  await watch;
  return heights.filter((height, index) => height !== heights[index - 1]);
};
