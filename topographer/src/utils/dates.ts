export const findDaysInBetween = (a: Date, b: Date) =>
  Math.round((a.getTime() - b.getTime()) / (1000 * 60 * 60 * 24));

export const parseDatesAsPayload = (a: Date, b: Date) => {
  const distance = findDaysInBetween(a, b);
  const remaining = findDaysInBetween(a, new Date());
  const delta = (distance - remaining) / distance;
  const closed = remaining < 0;

  return {
    closed,
    distance,
    remaining: closed ? 0 : remaining,
    delta: closed ? 1 : +delta.toFixed(2),
  };
};
