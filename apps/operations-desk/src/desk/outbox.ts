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
    takeBack: async (id: string) => {
      await answer();
      if (leaving.get(id)! <= Date.now()) return false;
      leaving.delete(id);
      return true;
    },
    holdLonger: async (id: string) => {
      await answer();
      const leavesAt = leaving.get(id);
      if (leavesAt === undefined || leavesAt <= Date.now()) return leavesAt;
      leaving.set(id, leavesAt + holdMinutes * minute);
      return leaving.get(id);
    },
  };
};
