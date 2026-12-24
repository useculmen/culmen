export const createNewIds = () => {
  const writer = Math.random().toString(36).slice(2);
  let count = 0;
  return () => {
    count += 1;
    return `${writer}/${count}`;
  };
};
