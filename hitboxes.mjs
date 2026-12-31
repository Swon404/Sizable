import { cell } from './rooms.mjs';

export const hitboxNames = { legacy: 'Original', forgiving: 'Forgiving' };

export function hazardOutline(type, box) {
  const { x, y, w, h } = box;
  if (type === 'burner') {
    return [[x, y + h - 5], [x + w * .4, y + h * .24], [x + w * .51, y + h * .47],
      [x + w * .72, y], [x + w, y + h - 5]];
  }
  if (type === 'quadSpikes') {
    const mx = x + w / 2;
    const my = y + h / 2;
    return [
      [[x + w * 0.25, my], [mx, y], [x + w * 0.75, my]],
      [[x + w * 0.25, my], [mx, y + h], [x + w * 0.75, my]],
      [[mx, y + h * 0.25], [x, my], [mx, y + h * 0.75]],
      [[mx, y + h * 0.25], [x + w, my], [mx, y + h * 0.75]],
    ];
  }
  const teeth = Math.ceil(w / cell);
  return Array.from({ length: teeth }, (_, index) => {
    const left = x + index * w / teeth;
    const right = x + (index + 1) * w / teeth;
    const ceiling = type === 'ceilingSpikes';
    return [[left, ceiling ? y : y + h], [(left + right) / 2, ceiling ? y + h : y], [right, ceiling ? y : y + h]];
  });
}

function intersects(rect, polygon) {
  const { x, y, w, h } = rect;
  const rectangle = [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
  const axes = [[1, 0], [0, 1]];
  for (const [index, point] of polygon.entries()) {
    const next = polygon[(index + 1) % polygon.length];
    if (next[0] !== point[0] || next[1] !== point[1]) axes.push([next[1] - point[1], point[0] - next[0]]);
  }
  return axes.every(([dx, dy]) => {
    const a = rectangle.map(([px, py]) => px * dx + py * dy);
    const b = polygon.map(([px, py]) => px * dx + py * dy);
    return Math.min(Math.max(...a), Math.max(...b)) - Math.max(Math.min(...a), Math.min(...b)) > 0.00001;
  });
}

export function touchesHazard(type, box, player) {
  if (type === 'spikes' || type === 'ceilingSpikes' || type === 'quadSpikes') return hazardOutline(type, box).some(polygon => intersects(player, polygon));
  const outline = hazardOutline(type, box);
  return outline.slice(0, -1).some((point, index) => {
    const next = outline[index + 1];
    const floor = box.y + box.h - 5;
    return intersects(player, [point, next, [next[0], floor], [point[0], floor]]);
  });
}
