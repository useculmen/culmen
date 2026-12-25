export const holdMinutes = 5;

const minute = 60_000;
const answerTime = 400;

const answer = () => new Promise((resolve) => setTimeout(resolve, answerTime));

export const createOutbox = () => {
  const leaving = new Map<string, number>();
  return {
    add: (id: string) => {
      const leavesAt = Date.now() + holdMinutes * minute;
      leaving.set(id, leavesAt);
      return leavesAt;
    },
    takeBack: async (ids: readonly string[]) => {
      await answer();
      const back = ids.filter((id) => (leaving.get(id) ?? 0) > Date.now());
      for (const id of back) leaving.delete(id);
      return new Set(back);
    },
    holdLonger: async (ids: readonly string[]) => {
      await answer();
      for (const id of ids) {
        const leavesAt = leaving.get(id);
        if (leavesAt !== undefined && leavesAt > Date.now())
          leaving.set(id, leavesAt + holdMinutes * minute);
      }
      return new Map(ids.flatMap((id) => (leaving.has(id) ? [[id, leaving.get(id)!]] : [])));
    },
  };
};
