// Drawings for the "Our way of working" section on the home page.
// Each one is built once as an SVG string: plan (target rings), build (blocks), stay with you (shields).
const ART = []
const C = 'stroke="#2b2222" stroke-width="1.1" stroke-linejoin="round"';
const defs = id => `<defs>
  <radialGradient id="orb${id}" cx="35%" cy="30%" r="75%"><stop offset="0" stop-color="#ff8a7a"/><stop offset=".55" stop-color="#e11d2a"/><stop offset="1" stop-color="#9e0f19"/></radialGradient>
  <radialGradient id="halo${id}"><stop offset="0" stop-color="#e11d2a" stop-opacity=".35"/><stop offset="1" stop-color="#e11d2a" stop-opacity="0"/></radialGradient>
  <radialGradient id="shadow${id}"><stop offset="0" stop-color="#8a6d60" stop-opacity=".28"/><stop offset="1" stop-color="#8a6d60" stop-opacity="0"/></radialGradient>
  <linearGradient id="glass${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".85"/><stop offset="1" stop-color="#eadfd8" stop-opacity=".35"/></linearGradient>
  <linearGradient id="beam${id}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#e11d2a" stop-opacity="0"/><stop offset=".5" stop-color="#e11d2a" stop-opacity=".45"/><stop offset="1" stop-color="#e11d2a" stop-opacity="0"/></linearGradient>
</defs>`;

// 1. Plan clearly: tilted glass rings stacked like a target, red point at the centre
{
  let s = defs(1) + `<ellipse cx="180" cy="228" rx="150" ry="30" fill="url(#shadow1)"/>`;
  s += `<path d="M30 230 L180 214 L330 230" fill="none" stroke="url(#beam1)" stroke-width="2"/>`;
  const rings = [[200, 124, 62], [160, 96, 48], [120, 68, 34]];
  rings.forEach(([y, rx, ry], i) => {
    s += `<ellipse cx="180" cy="${y + 8}" rx="${rx}" ry="${ry}" fill="#d9cbc2" opacity=".35"/>`;
    s += `<ellipse cx="180" cy="${y}" rx="${rx}" ry="${ry}" fill="url(#glass1)" ${C}/>`;
    s += `<ellipse cx="180" cy="${y}" rx="${rx - 14}" ry="${ry - 7}" fill="none" stroke="#2b2222" stroke-width=".6" opacity=".5" stroke-dasharray="${i === 1 ? '3 5' : 'none'}"/>`;
  });
  s += `<line x1="180" y1="200" x2="180" y2="80" stroke="#2b2222" stroke-width="1.1"/>`;
  s += `<g class="hw-orb"><circle cx="180" cy="66" r="70" fill="url(#halo1)"/></g><circle cx="180" cy="66" r="28" fill="url(#orb1)"/>`;
  ART.push(`<svg viewBox="0 0 360 260" aria-hidden="true">${s}</svg>`);
}

// 2. Build carefully: isometric staircase of glass blocks, a red block being set on top
{
  const u = 44, ox = 205, oy = 150, k = Math.cos(Math.PI / 6);
  const P = (x, y, z) => [ox + (x - y) * k * u, oy + (x + y) * .5 * u - z * u];
  const poly = (pts, fill, extra = '') => `<polygon points="${pts.map(p => P(...p).map(n => n.toFixed(1)).join(',')).join(' ')}" fill="${fill}" ${C} ${extra}/>`;
  const cube = (x, y, z, red) => {
    const top = [[x,y,z+1],[x+1,y,z+1],[x+1,y+1,z+1],[x,y+1,z+1]];
    const right = [[x+1,y,z],[x+1,y+1,z],[x+1,y+1,z+1],[x+1,y,z+1]];
    const left = [[x,y+1,z],[x+1,y+1,z],[x+1,y+1,z+1],[x,y+1,z+1]];
    return red
      ? poly(left, '#b3121d') + poly(right, '#e11d2a') + poly(top, '#ff6f61')
      : poly(left, '#e7ddd6') + poly(right, '#f4eee9') + poly(top, '#fffdfb');
  };
  let s = defs(2) + `<ellipse cx="190" cy="232" rx="140" ry="28" fill="url(#shadow2)"/>`;
  const blocks = [];
  [[-2, 3], [-1, 2], [0, 1]].forEach(([x, h]) => { for (let z = 0; z < h; z++) blocks.push([x, -1, z], [x, 0, z]); });
  blocks.sort((a, b) => (a[0] + a[1]) - (b[0] + b[1]) || a[2] - b[2]).forEach(b => s += cube(...b));
  // red block hovering above the lowest step, with a dashed guide and shadow
  const [gx, gy] = P(.5, -.5, 1);
  s += `<ellipse cx="${gx}" cy="${gy + 2}" rx="30" ry="11" fill="#e11d2a" opacity=".18"/>`;
  s += `<g class="hw-float"><circle cx="${P(.5,-.5,2.9)[0]}" cy="${P(.5,-.5,2.9)[1]}" r="66" fill="url(#halo2)" class="hw-orb"/>${cube(0, -1, 2.3, true)}</g>`;
  s += `<path d="M${gx} ${gy - 6}V${gy - 44}" stroke="#e11d2a" stroke-width="1.2" stroke-dasharray="3 4"/>`;
  ART.push(`<svg viewBox="0 0 360 260" aria-hidden="true">${s}</svg>`);
}

// 3. Stay with you: two glass shields, a red glow behind, soft light lines on the floor
{
  const shield = (dx, dy) => `M${180+dx} ${36+dy} C${214+dx} ${54+dy} ${242+dx} ${58+dy} ${258+dx} ${58+dy} V${126+dy} C${258+dx} ${180+dy} ${222+dx} ${208+dy} ${180+dx} ${224+dy} C${138+dx} ${208+dy} ${102+dx} ${180+dy} ${102+dx} ${126+dy} V${58+dy} C${118+dx} ${58+dy} ${146+dx} ${54+dy} ${180+dx} ${36+dy}Z`;
  let s = defs(3) + `<ellipse cx="180" cy="236" rx="150" ry="26" fill="url(#shadow3)"/>`;
  for (let i = 0; i < 4; i++) s += `<path d="M${40 + i * 18} ${244 - i * 4} Q180 ${222 - i * 6} ${320 - i * 18} ${244 - i * 4}" fill="none" stroke="url(#beam3)" stroke-width="${1.6 - i * .3}"/>`;
  s += `<g class="hw-orb"><circle cx="232" cy="78" r="84" fill="url(#halo3)"/></g><circle cx="232" cy="78" r="40" fill="url(#orb3)"/>`;
  s += `<path d="${shield(22, -12)}" fill="url(#glass3)" ${C} opacity=".8"/>`;
  s += `<path d="${shield(0, 0)}" fill="url(#glass3)" ${C}/>`;
  s += `<path d="${shield(0, 0)}" fill="none" stroke="#2b2222" stroke-width=".6" opacity=".45" transform="translate(180 130) scale(.8) translate(-180 -130)"/>`;
  s += `<path d="M150 128l20 20 40-42" fill="none" stroke="#e11d2a" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`;
  ART.push(`<svg viewBox="0 0 360 260" aria-hidden="true">${s}</svg>`);
}

export default ART
