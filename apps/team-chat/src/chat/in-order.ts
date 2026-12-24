interface Changes {
  restore: () => void;
  made: number;
  last: Promise<void>;
}

export const createInOrder = (onFailure: () => void) => {
  const all = new Map<string, Changes>();
  return <T>(
    key: string,
    before: T,
    next: T,
    show: (value: T) => void,
    save: () => Promise<void>,
  ) => {
    const changes = all.get(key) ?? {
      restore: () => show(before),
      made: 0,
      last: Promise.resolve(),
    };
    all.set(key, changes);
    changes.made += 1;
    const turn = changes.made;
    show(next);
    changes.last = changes.last.then(save).then(
      () => {
        changes.restore = () => show(next);
      },
      () => {
        if (turn === changes.made) changes.restore();
        onFailure();
      },
    );
    void changes.last.then(() => turn === changes.made && all.delete(key));
  };
};
