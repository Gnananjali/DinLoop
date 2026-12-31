// Replaces the plain card from app.js
$('card').onclick = async () => {
  try {
    await Promise.all([document.fonts.load('700 100px Caveat'), document.fonts.load('800 50px Nunito')]);
  } catch {}

  const c = document.createElement('canvas');
  c.width = c.height = 1080;
  const x = c.getContext('2d');
  const ink = '#1d2366';
  const done = plan.topics.filter(t => t.done).length;
  const percent = Math.round(done / plan.topics.length * 100);
  const left = Math.max(daysLeft(), 0);

  const box = (bx, by, w, h, fill) => {
    x.fillStyle = fill;
    x.fillRect(bx, by, w, h);
  };
  const text = (t, y, font, color = ink) => {
    x.font = font;
    x.fillStyle = color;
    x.textAlign = 'center';
    x.fillText(t, 540, y, 760);
  };

  // graph paper
  box(0, 0, 1080, 1080, '#fdfcf7');
  for (let i = 0; i < 1080; i += 45) {
    box(i, 0, 2, 1080, '#dfe6f7');
    box(0, i, 1080, 2, '#dfe6f7');
  }

  // sticky note with shadow and tape
  box(126, 146, 860, 820, 'rgba(29,35,102,.18)');
  box(110, 130, 860, 820, '#ffe566');
  box(420, 100, 240, 60, 'rgba(255,93,143,.75)');

  text('My exam countdown', 265, '700 90px Caveat, cursive');
  text(String(left), 560, '800 300px Nunito, sans-serif', '#ff3d77');
  text(left === 1 ? 'day left' : 'days left', 650, '700 90px Caveat, cursive');

  // progress bar
  box(200, 720, 680, 70, ink);
  box(208, 728, 664, 54, '#fff');
  box(208, 728, 664 * percent / 100, 54, '#23b783');
  text(`${done} of ${plan.topics.length} topics done (${percent}%)`, 860, '800 46px Nunito, sans-serif');
  text('What are you preparing for?', 1030, '700 60px Caveat, cursive');

  const a = document.createElement('a');
  a.download = 'my-countdown.png';
  a.href = c.toDataURL('image/png');
  a.click();
};