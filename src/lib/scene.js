// The picture on the wall before you bring your own: a house in the woods, drawn here.
export function scene(w = 1200, h = 800) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d'); x.scale(w / 1200, h / 800);
  let seed = 7; const roll = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const wash = (y0, y1, ...stops) => { const g = x.createLinearGradient(0, y0, 0, y1); stops.forEach(([p, col]) => g.addColorStop(p, col)); return g; };
  x.fillStyle = wash(0, 800, [0, '#5b7fb0'], [0.42, '#e6b9a0'], [0.62, '#f3d9b0'], [1, '#6a6f8c']); x.fillRect(0, 0, 1200, 800);
  x.fillStyle = '#fff3d2'; x.beginPath(); x.arc(865, 235, 78, 0, 7); x.fill();
  const woods = (base, low, high, step, col) => { x.fillStyle = col; for (let i = -40; i < 1240; i += step) { const t = low + roll() * high, half = 20 + roll() * 22; x.beginPath(); x.moveTo(i - half, base); x.lineTo(i + roll() * 8, base - t); x.lineTo(i + half, base); x.fill(); } };
  woods(520, 90, 110, 26, '#7d86a6'); woods(560, 130, 150, 38, '#46546a'); 
  x.fillStyle = wash(540, 800, [0, '#7e86a0'], [1, '#2c3550']); x.fillRect(0, 548, 1200, 252);
  x.fillStyle = 'rgb(255 238 200 / .5)'; for (let i = 0; i < 26; i++) x.fillRect(800 + roll() * 130 - i, 562 + i * 9, 20 + roll() * 60, 2.5);
  x.fillStyle = '#8c3b2c'; x.fillRect(300, 420, 230, 150); x.fillStyle = '#3a2430'; x.beginPath(); x.moveTo(272, 424); x.lineTo(415, 316); x.lineTo(558, 424); x.fill();
  x.fillStyle = '#ffe08a'; x.fillRect(332, 462, 50, 56); x.fillRect(448, 462, 50, 56); x.fillStyle = '#4c2128'; x.fillRect(398, 480, 36, 90);
  x.globalAlpha = 0.22; x.fillStyle = '#ffd98a'; x.fillRect(332, 574, 50, 70); x.fillRect(448, 574, 50, 70); x.globalAlpha = 1;
  woods(620, 170, 170, 210, '#1f2b36');
  return c;
}
