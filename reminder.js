// Missed-work banner and daily calendar reminder
const read = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };

const banner = document.createElement('p');
banner.setAttribute('role', 'status');
banner.style.cssText = 'background:#ffd0dd;border:2px solid #1d2366;border-radius:10px;padding:.7rem;font-weight:700';
$('summary').after(banner);

const tools = document.createElement('div');
tools.style.textAlign = 'center';
tools.innerHTML = '<label>Remind me daily at <input id="time" type="time" value="19:00" style="width:auto"></label><button id="remind" type="button">Add to my calendar</button>';
$('card').after(tools);

function checkMissed() {
  banner.hidden = true;
  tools.hidden = !plan;
  if (!plan) return;

  const today = key(new Date());
  const isOpen = name => plan.topics.some(t => t.name === name && !t.done);
  const last = read('today');
  if (last && last.date < today) {
    write('missed', { date: today, names: last.names.filter(isOpen) });
  }

  // Remember what is planned for today
  const names = [];
  const heading = [...$('plan').querySelectorAll('h3')].find(h => h.textContent === 'Today');
  for (let el = heading && heading.nextElementSibling; el && el.tagName === 'LABEL'; el = el.nextElementSibling) {
    names.push(el.textContent);
  }
  write('today', { date: today, names });

  const missed = read('missed');
  const pending = missed && missed.date === today ? missed.names.filter(isOpen) : [];
  if (pending.length) {
    banner.textContent = `You missed: ${pending.join(', ')}. Your plan has been rearranged.`;
    banner.hidden = false;
  }
}

const originalRender = render;
render = () => { originalRender(); checkMissed(); };

$('remind').onclick = () => {
  const [h, m] = ($('time').value || '19:00').split(':').map(Number);
  const start = new Date();
  start.setHours(h, m, 0, 0);
  if (start < new Date()) start.setDate(start.getDate() + 1);
  const count = Math.round((new Date(plan.date + 'T00:00') - new Date(start).setHours(0, 0, 0, 0)) / 86400000);
  if (count < 1) { $('msg').textContent = 'No days left to remind you before the exam.'; return; }

  const stamp = d => key(d).replaceAll('-', '') + 'T' + d.toTimeString().slice(0, 8).replaceAll(':', '');
  const ics = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Dinloop//EN', 'BEGIN:VEVENT',
    `UID:${Date.now()}@dinloop`, `DTSTAMP:${stamp(new Date())}Z`, `DTSTART:${stamp(start)}`,
    'DURATION:PT15M', `RRULE:FREQ=DAILY;COUNT=${count}`,
    'SUMMARY:Check my study plan', `DESCRIPTION:${location.href}`,
    'BEGIN:VALARM', 'TRIGGER:PT0M', 'ACTION:DISPLAY', 'DESCRIPTION:Check my study plan', 'END:VALARM',
    'END:VEVENT', 'END:VCALENDAR'
  ].join('\r\n');

  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' }));
  a.download = 'study-reminder.ics';
  a.click();
};

render();