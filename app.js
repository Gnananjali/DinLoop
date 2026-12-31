// Paste your own config from Firebase console > Project settings
const firebaseConfig = {
  apiKey: 'AIzaSyBFKKZzo2f0YnlseVc2HT2mCCHne1EZuFM',
  authDomain: 'dinloop-e3977.firebaseapp.com',
  projectId: 'dinloop-e3977',
  appId: '1:168891848587:web:591617f3495b938a64818e'
};


const $ = id => document.getElementById(id);
const key = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const midnight = () => new Date(new Date().setHours(0, 0, 0, 0));
const daysLeft = () => Math.round((new Date(plan.date + 'T00:00') - midnight()) / 86400000);

let plan = null, user = null, auth = null, db = null;
try { plan = JSON.parse(localStorage.getItem('plan')); } catch {}

function save() {
  try { localStorage.setItem('plan', JSON.stringify(plan)); } catch {}
  if (user && plan) db.collection('users').doc(user.uid).set(plan)
    .catch(() => { $('msg').textContent = 'Could not save online. Saved on this device.'; });
}

function render() {
  $('plan').replaceChildren();
  $('card').hidden = !plan;
  if (!plan) { $('summary').textContent = ''; return; }

  const left = daysLeft();
  const done = plan.topics.filter(t => t.done).length;
  $('summary').textContent = `${Math.max(left, 0)} days left, ${Math.round(done / plan.topics.length * 100)}% done`;

  // Unfinished topics are re-split every day, so missed work moves forward.
  // The last day before the exam is kept for revision when there is room.
  const today = key(new Date());
  const open = plan.topics.filter(t => !t.done || t.done === today);
  const studyDays = Math.max(left > 1 ? left - 1 : 1, 1);
  const perDay = Math.ceil(open.length / studyDays);

  const addDay = (offset, items, note) => {
    const date = midnight();
    date.setDate(date.getDate() + offset);
    const h = document.createElement('h3');
    h.textContent = offset === 0 ? 'Today' : date.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });
    $('plan').append(h);
    if (note) $('plan').append(note);
    items.forEach(t => {
      const label = document.createElement('label');
      const box = document.createElement('input');
      box.type = 'checkbox';
      box.checked = !!t.done;
      box.onchange = () => { t.done = box.checked ? today : null; save(); render(); };
      label.append(box, t.name);
      $('plan').append(label);
    });
  };

  // Spread topics evenly over all study days, keeping their order
  const days = new Map();
  open.forEach((t, i) => {
    const offset = Math.floor(i * studyDays / open.length);
    if (!days.has(offset)) days.set(offset, []);
    days.get(offset).push(t);
  });
  if (perDay > 3) {
    const warn = document.createElement('p');
    warn.textContent = `Tight schedule: up to ${perDay} topics a day. Put the most important topics first in your list.`;
    $('plan').append(warn);
  }
  days.forEach((items, offset) => addDay(offset, items));
  if (left > 1) addDay(left - 1, [], 'Revise everything');
}

$('setup').onsubmit = e => {
  e.preventDefault();
  const names = $('topics').value.split('\n').map(s => s.trim()).filter(Boolean);
  if (!names.length) return;
  if ($('date').value < key(new Date())) { $('msg').textContent = 'Pick a date from today onwards.'; return; }
  if (plan && !confirm('Replace your current plan?')) return;
  plan = { date: $('date').value, topics: names.map(name => ({ name, done: null })) };
  save(); render();
};

$('card').onclick = () => {
  const c = document.createElement('canvas');
  c.width = c.height = 1080;
  const x = c.getContext('2d');
  x.fillStyle = '#171c4a';
  x.fillRect(0, 0, 1080, 1080);
  x.fillStyle = '#ffd84d';
  x.textAlign = 'center';
  x.font = 'bold 72px system-ui, sans-serif';
  x.fillText($('summary').textContent, 540, 560, 960);
  const a = document.createElement('a');
  a.download = 'my-countdown.png';
  a.href = c.toDataURL('image/png');
  a.click();
};

const fail = e => { $('msg').textContent = e.message; };

if (firebaseConfig.apiKey === 'PASTE_HERE' || !window.firebase) {
  $('msg').textContent = 'Sign-in is off. Add your Firebase config in app.js.';
  $('login').hidden = $('reset').hidden = true;
} else {
  firebase.initializeApp(firebaseConfig);
  auth = firebase.auth();
  db = firebase.firestore();

  $('login').onsubmit = e => {
    e.preventDefault();
    const create = e.submitter && e.submitter.name === 'up';
    const method = create ? 'createUserWithEmailAndPassword' : 'signInWithEmailAndPassword';
    auth[method]($('email').value, $('password').value).catch(fail);
  };
  $('reset').onclick = () => auth.sendPasswordResetEmail($('email').value)
    .then(() => { $('msg').textContent = 'If that account exists, a reset email is on its way.'; }).catch(fail);
  $('out').onclick = () => auth.signOut().then(() => {
    plan = null;
    try { localStorage.removeItem('plan'); } catch {}
    render();
  });

  auth.onAuthStateChanged(async u => {
    user = u;
    $('login').hidden = $('reset').hidden = !!u;
    $('out').hidden = !u;
    $('who').textContent = u ? `Signed in as ${u.email}` : 'Sign in to save your plan to your account.';
    $('msg').textContent = '';
    if (!u) return;
    try {
      const doc = await db.collection('users').doc(u.uid).get();
      if (doc.exists) plan = doc.data();
      save(); render();
    } catch (e) { fail(e); }
  });
}

render();