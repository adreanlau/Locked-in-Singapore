// The short way round for an angle: always between -half a turn and +half a turn, however many whole turns are in it.
export const angN = a => a - Math.PI * 2 * Math.round(a / (Math.PI * 2));
