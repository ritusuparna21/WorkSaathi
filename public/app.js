/* WorkSaathi prototype: browser-side records, voice entry and report export. */
const STORAGE_KEY = 'worksaathi-prototype-v1';
const $ = (id) => document.getElementById(id);
const today = new Date().toISOString().slice(0, 10);
let state = loadState();
let role = 'Worker';
let toastTimer;

function loadState() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (saved && Array.isArray(saved.agreements) && Array.isArray(saved.attendance) && Array.isArray(saved.payments)) return saved;
  } catch (error) { console.warn('Could not read saved WorkSaathi records.', error); }
  return { agreements: [], attendance: [], payments: [] };
}
function saveState() { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); }
function id() { return `${Date.now()}-${Math.random().toString(16).slice(2, 8)}`; }
function money(value) { return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(Number(value) || 0); }
function safe(value) { return String(value ?? '').replace(/[&<>"']/g, ch => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[ch])); }
function dateText(value) { if (!value) return '—'; return new Date(`${value}T00:00:00`).toLocaleDateString('en-IN', { day:'2-digit', month:'short', year:'numeric' }); }
function agreementById(value) { return state.agreements.find(item => item.id === value); }
function agreementLabel(item) { return `${item.worker} · ${item.work}`; }
function totalPaid(agreementId) { return state.payments.filter(p => p.agreementId === agreementId).reduce((sum, p) => sum + Number(p.amount), 0); }
function showToast(message) {
  const element = $('toast'); element.textContent = message; element.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => element.classList.remove('show'), 2800);
}
function setNotice(message) { $('notice').textContent = message; $('notice').classList.remove('hidden'); }
function navigate(page) {
  document.querySelectorAll('.page').forEach(section => section.classList.toggle('active', section.id === `page-${page}`));
  document.querySelectorAll('.nav-item').forEach(button => button.classList.toggle('active', button.dataset.page === page));
  const titles = { dashboard:'Good day!', agreements:'Work agreements', attendance:'Attendance', payments:'Payments', records:'My work records' };
  $('pageTitle').textContent = titles[page] || 'WorkSaathi';
  window.scrollTo({ top: 0, behavior: 'smooth' });
  render();
}
function setRole(nextRole) {
  role = nextRole;
  $('roleToggle').textContent = `${role} view`;
  $('welcomeName').textContent = `Welcome, ${role}`;
  $('roleCaption').textContent = `${role} workspace`;
  $('avatar').textContent = role[0];
  showToast(`Switched to ${role.toLowerCase()} view. You can now confirm or dispute records.`);
  render();
}
function renderSelects() {
  const options = state.agreements.map(a => `<option value="${safe(a.id)}">${safe(agreementLabel(a))} — ${money(a.wage)}/day</option>`).join('');
  ['attendanceAgreement', 'paymentAgreement'].forEach(idName => {
    const select = $(idName); const previous = select.value;
    select.innerHTML = `<option value="">Select an agreement</option>${options}`;
    if (state.agreements.some(a => a.id === previous)) select.value = previous;
  });
}
function renderDashboard() {
  $('statAgreements').textContent = state.agreements.length;
  $('statDays').textContent = state.attendance.length;
  $('statPaid').textContent = money(state.payments.reduce((sum, p) => sum + Number(p.amount), 0));
  $('statPending').textContent = [...state.agreements, ...state.attendance, ...state.payments].filter(item => item.status === 'Pending').length;
  $('summaryDate').textContent = new Date().toLocaleDateString('en-IN', { day:'numeric', month:'short', year:'numeric' });
  const activity = buildActivity().slice(0, 4);
  $('recentList').innerHTML = activity.length ? activity.map(activityMarkup).join('') : 'No records yet. Create your first work agreement to get started.';
}
function badge(status) { const className = status === 'Disputed' ? 'disputed' : status === 'Pending' ? 'pending' : ''; return `<span class="status ${className}">${safe(status || 'Pending')}</span>`; }
function renderAgreements() {
  $('agreementCount').textContent = `${state.agreements.length} records`;
  $('agreementRows').innerHTML = state.agreements.length ? state.agreements.map(a => `<tr><td><strong>${safe(a.worker)}</strong><br><span class="muted">${safe(a.employer)}</span></td><td>${safe(a.work)}</td><td>${safe(a.duration)} days</td><td>${money(a.wage)}</td><td>${badge(a.status)}</td><td>${confirmationActions('agreement', a.id, a.status)}</td></tr>`).join('') : '<tr><td colspan="6" class="table-empty">No agreements added yet.</td></tr>';
}
function renderAttendance() {
  $('attendanceCount').textContent = `${state.attendance.length} entries`;
  $('attendanceRows').innerHTML = state.attendance.length ? [...state.attendance].reverse().map(item => { const a = agreementById(item.agreementId); return `<tr><td>${dateText(item.date)}</td><td>${safe(a ? agreementLabel(a) : 'Agreement unavailable')}</td><td>${safe(item.attendance)}</td><td>${safe(item.note || '—')}</td><td>${badge(item.status)} ${confirmationActions('attendance', item.id, item.status)}</td></tr>`; }).join('') : '<tr><td colspan="5" class="table-empty">No attendance entries yet.</td></tr>';
}
function renderPayments() {
  $('paymentCount').textContent = `${state.payments.length} payments`;
  $('paymentRows').innerHTML = state.payments.length ? [...state.payments].reverse().map(item => { const a = agreementById(item.agreementId); return `<tr><td>${dateText(item.date)}</td><td>${safe(a ? agreementLabel(a) : 'Agreement unavailable')}</td><td><strong>${money(item.amount)}</strong></td><td>${safe(item.method)}</td><td>${badge(item.status)} ${confirmationActions('payment', item.id, item.status)}</td></tr>`; }).join('') : '<tr><td colspan="5" class="table-empty">No payments recorded yet.</td></tr>';
}
function confirmationActions(type, itemId, status) {
  if (status !== 'Pending') return '';
  return `<button class="small-action" data-confirm="${type}" data-id="${safe(itemId)}">Confirm</button><button class="small-action" data-dispute="${type}" data-id="${safe(itemId)}">Dispute</button>`;
}
function buildActivity() {
  const all = [];
  state.agreements.forEach(a => all.push({ date:a.createdAt, title:'Work agreement created', detail:`${a.worker} · ${a.work} · ${money(a.wage)} per day`, type:'Agreement' }));
  state.attendance.forEach(a => all.push({ date:a.date, title:'Attendance recorded', detail:`${a.attendance} · ${a.note || 'No note added'}`, type:'Attendance' }));
  state.payments.forEach(p => all.push({ date:p.date, title:'Payment recorded', detail:`${money(p.amount)} via ${p.method}`, type:'Payment' }));
  return all.sort((a,b) => String(b.date).localeCompare(String(a.date)));
}
function activityMarkup(item) { return `<div class="timeline-item"><span class="timeline-mark"></span><div><strong>${safe(item.title)}</strong><p>${safe(item.detail)} · ${dateText(item.date)}</p></div></div>`; }
function renderRecords() {
  $('recordAgreements').textContent = state.agreements.length;
  $('recordAttendance').textContent = state.attendance.length;
  $('recordPayments').textContent = money(state.payments.reduce((sum,p) => sum + Number(p.amount), 0));
  const activity = buildActivity();
  $('timeline').classList.toggle('empty-state', activity.length === 0);
  $('timeline').innerHTML = activity.length ? activity.map(activityMarkup).join('') : 'Your activity will appear here.';
}
function render() { renderSelects(); renderDashboard(); renderAgreements(); renderAttendance(); renderPayments(); renderRecords(); }

// Navigation and role switching.
document.querySelectorAll('.nav-item').forEach(button => button.addEventListener('click', () => navigate(button.dataset.page)));
document.querySelectorAll('[data-go]').forEach(button => button.addEventListener('click', () => navigate(button.dataset.go)));
$('roleToggle').addEventListener('click', () => setRole(role === 'Worker' ? 'Employer' : 'Worker'));

// Calculate an estimated agreement value as the user enters the wage and duration.
function updateEstimate() {
  const days = Number($('duration').value) || 0;
  const wage = Number($('dailyWage').value) || 0;
  $('estimatedTotal').textContent = money(days * wage);
}
$('duration').addEventListener('input', updateEstimate);
$('dailyWage').addEventListener('input', updateEstimate);

$('agreementForm').addEventListener('submit', event => {
  event.preventDefault();
  const agreement = {
    id:id(), worker:$('workerName').value.trim(), employer:$('employerName').value.trim(), work:$('workType').value.trim(),
    startDate:$('startDate').value, duration:Number($('duration').value), wage:Number($('dailyWage').value),
    notes:$('agreementNotes').value.trim(), status:'Pending', createdAt:today
  };
  if (!agreement.worker || !agreement.employer || !agreement.work || !agreement.startDate || agreement.duration < 1 || agreement.wage < 1) return showToast('Please complete all required agreement fields.');
  state.agreements.push(agreement); saveState(); event.target.reset(); updateEstimate(); render();
  setNotice('Agreement saved as Pending. Switch to Employer view and confirm or dispute it.');
  showToast('Work agreement saved successfully.');
});

$('attendanceForm').addEventListener('submit', event => {
  event.preventDefault();
  const agreementId = $('attendanceAgreement').value;
  const item = { id:id(), agreementId, date:$('attendanceDate').value, attendance:$('attendanceStatus').value, note:$('attendanceNote').value.trim(), status:'Pending' };
  if (!agreementById(agreementId) || !item.date) return showToast('Select an agreement and attendance date.');
  state.attendance.push(item); saveState(); event.target.reset(); render();
  setNotice('Attendance saved as Pending. Ask the other party to review it.'); showToast('Attendance entry saved.');
});

$('paymentForm').addEventListener('submit', event => {
  event.preventDefault();
  const item = { id:id(), agreementId:$('paymentAgreement').value, amount:Number($('paymentAmount').value), date:$('paymentDate').value, method:$('paymentMethod').value, note:$('paymentNote').value.trim(), status:'Pending' };
  if (!agreementById(item.agreementId) || item.amount < 1 || !item.date) return showToast('Select an agreement and enter a valid payment.');
  state.payments.push(item); saveState(); event.target.reset(); render();
  setNotice('Payment saved as Pending. Ask the other party to review it.'); showToast('Payment entry saved.');
});

// Confirmation controls are delegated because table rows are re-rendered after changes.
document.addEventListener('click', event => {
  const confirmButton = event.target.closest('[data-confirm]');
  const disputeButton = event.target.closest('[data-dispute]');
  const button = confirmButton || disputeButton;
  if (!button) return;
  const type = button.dataset.confirm || button.dataset.dispute;
  const collection = type === 'agreement' ? state.agreements : type === 'attendance' ? state.attendance : state.payments;
  const record = collection.find(item => item.id === button.dataset.id);
  if (!record) return;
  record.status = confirmButton ? 'Confirmed' : 'Disputed';
  record.reviewedBy = role;
  saveState(); render();
  showToast(`${type[0].toUpperCase()}${type.slice(1)} ${record.status.toLowerCase()}.`);
});

// Browser speech recognition: the selected language is passed to the speech engine.
function startVoice(targetId, button) {
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRecognition) return showToast('Voice input is not supported in this browser. Try Chrome on Android.');
  const recognition = new SpeechRecognition();
  recognition.lang = $('language').value;
  recognition.interimResults = false;
  recognition.maxAlternatives = 1;
  button.classList.add('listening'); button.textContent = '● Listening…';
  recognition.onresult = event => {
    const transcript = event.results[0][0].transcript;
    const target = $(targetId);
    target.value = target.value ? `${target.value} ${transcript}` : transcript;
    target.dispatchEvent(new Event('input', { bubbles:true }));
    showToast(`Recognised: ${transcript}`);
  };
  recognition.onerror = event => showToast(event.error === 'not-allowed' ? 'Microphone permission was blocked. Allow microphone access and try again.' : 'Could not hear clearly. Please try again in a quieter place.');
  recognition.onend = () => { button.classList.remove('listening'); button.textContent = targetId === 'agreementNotes' ? '🎙 Speak terms' : targetId === 'attendanceNote' ? '🎙 Speak note' : '🎙 Speak note'; };
  try { recognition.start(); } catch (error) { showToast('Voice input could not start. Please try again.'); recognition.onend(); }
}
document.querySelectorAll('[data-voice]').forEach(button => button.addEventListener('click', () => startVoice(button.dataset.voice, button)));

// Download a simple CSV report that can be opened in spreadsheet software.
function csvCell(value) { return `"${String(value ?? '').replace(/"/g, '""')}"`; }
$('downloadReport').addEventListener('click', () => {
  if (!state.agreements.length && !state.attendance.length && !state.payments.length) return showToast('There are no records to download yet.');
  const rows = [['Record type','Date','Worker','Employer','Work / details','Duration / status','Amount (INR)','Payment method','Confirmation']];
  state.agreements.forEach(a => rows.push(['Agreement',a.startDate,a.worker,a.employer,a.work,`${a.duration} days`,a.wage,'',a.status]));
  state.attendance.forEach(item => { const a = agreementById(item.agreementId) || {}; rows.push(['Attendance',item.date,a.worker || '',a.employer || '',item.note || item.attendance,item.attendance,'','',''+item.status]); });
  state.payments.forEach(item => { const a = agreementById(item.agreementId) || {}; rows.push(['Payment',item.date,a.worker || '',a.employer || '',item.note || 'Wage payment','',item.amount,item.method,item.status]); });
  const csv = '\uFEFF' + rows.map(row => row.map(csvCell).join(',')).join('\r\n');
  const blob = new Blob([csv], { type:'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob); const link = document.createElement('a');
  link.href = url; link.download = `worksaathi-report-${today}.csv`; document.body.appendChild(link); link.click(); link.remove(); URL.revokeObjectURL(url);
  showToast('Your CSV report has been downloaded.');
});

$('clearData').addEventListener('click', () => {
  const approved = window.confirm('Clear all WorkSaathi demo records saved in this browser? This cannot be undone.');
  if (!approved) return;
  state = { agreements:[], attendance:[], payments:[] }; saveState(); render(); setNotice('Demo records have been cleared from this browser.'); showToast('Demo data cleared.');
});

// Set sensible defaults and initialise the prototype.
['startDate','attendanceDate','paymentDate'].forEach(idName => { $(idName).value = today; });
$('todayLabel').textContent = new Date().toLocaleDateString('en-IN', { weekday:'long', month:'long', day:'numeric' }).toUpperCase();
render();
