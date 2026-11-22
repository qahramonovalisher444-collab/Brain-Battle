const toast = document.querySelector('.toast');
let toastTimer;
document.querySelectorAll('[data-toast]').forEach((button) => {
  button.addEventListener('click', (event) => {
    event.preventDefault();
    toast.textContent = button.dataset.toast;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('show'), 2800);
  });
});
document.querySelector('.menu-btn')?.addEventListener('click', () => {
  const links = document.querySelector('.nav-links');
  links?.classList.toggle('mobile-open');
  if (links?.classList.contains('mobile-open')) {
    links.style.cssText = 'display:flex;position:absolute;top:78px;left:0;right:0;z-index:5;background:#fff;box-shadow:0 15px 25px #1b203015;padding:20px;flex-direction:column;gap:18px';
  } else if (links) {
    links.style.cssText = '';
  }
});

document.querySelector('.question-preview button')?.addEventListener('click', () => {
  document.querySelector('.quiz-modal')?.classList.add('open');
  document.querySelector('.quiz-modal')?.setAttribute('aria-hidden', 'false');
});

const quizModal = document.querySelector('.quiz-modal');
quizModal?.querySelector('.quiz-close')?.addEventListener('click', () => {
  quizModal.classList.remove('open');
  quizModal.setAttribute('aria-hidden', 'true');
});

const testModal = document.querySelector('.test-modal');
const demoQuestions = {
  matematika: ['2 + 3 nechaga teng?', '10 ning yarmi nechaga teng?', '5 × 4 nechaga teng?', '12 − 7 nechaga teng?', '100 ning 10 foizi qancha?'],
  fizika: ['Tezlikning o‘lchov birligi qaysi?', 'Og‘irlik kuchi qaysi birlikda o‘lchanadi?', 'Yorug‘lik tezligi nimaga yaqin?', 'Elektr toki birligi qaysi?', 'Kuch formulasi qaysi?'],
  kimyo: ['Suvning formulasi qaysi?', 'Kislorod belgisi qaysi?', 'Osh tuzining formulasi qaysi?', 'Atom yadrosida nimalar bor?', 'CO2 qanday gaz?'],
  ingliz_tili: ['“Kitob” so‘zining tarjimasi?', '“School” nimani anglatadi?', '“Good” so‘zining ma’nosi?', '“Apple” nima?', '“I am” qanday tarjima qilinadi?']
};
const demoAnswers = [['5', '6', '4', '7'], ['5', '20', '10', '15'], ['20', '9', '25', '15'], ['10%', '1%', '5%', '20%']];
let testState = { questions: [], index: 0, score: 0, timer: null, seconds: 600 };
const openTest = () => { testModal?.classList.add('open'); testModal?.setAttribute('aria-hidden', 'false'); };
document.querySelectorAll('.primary-btn').forEach((button) => { if (button.textContent.includes('Boshlash') || button.textContent.includes('Musobaqaga')) button.addEventListener('click', (e) => { e.preventDefault(); openTest(); }); });
testModal?.querySelector('.test-close')?.addEventListener('click', () => { testModal.classList.remove('open'); testModal.setAttribute('aria-hidden', 'true'); clearInterval(testState.timer); });
testModal?.querySelector('.test-begin')?.addEventListener('click', () => {
  const subject = document.querySelector('#subject-select').value;
  testState = { questions: demoQuestions[subject].map((text, i) => ({ text, options: subject === 'matematika' ? demoAnswers[i] : ['A javob', 'B javob', 'C javob', 'D javob'], correct: 0 })), index: 0, score: 0, seconds: 600, timer: null };
  testModal.querySelector('.test-start').hidden = true; testModal.querySelector('.test-run').hidden = false; testModal.querySelector('.test-result').hidden = true;
  const tick = () => { const min = Math.floor(testState.seconds / 60); const sec = testState.seconds % 60; testModal.querySelector('.test-timer').textContent = `${min}:${String(sec).padStart(2, '0')}`; if (testState.seconds-- <= 0) finishTest(); };
  clearInterval(testState.timer); tick(); testState.timer = setInterval(tick, 1000); renderQuestion();
});
function renderQuestion() { const q = testState.questions[testState.index]; if (!q) return finishTest(); const options = Array.isArray(q.options) ? q.options : ['A javob', 'B javob', 'C javob', 'D javob']; testModal.querySelector('.test-counter').textContent = `${testState.index + 1} / ${testState.questions.length}`; testModal.querySelector('.test-question').textContent = q.text || 'Savol'; const answers = testModal.querySelector('.test-answers'); answers.innerHTML = options.map((option, i) => `<button data-answer="${i}">${String.fromCharCode(65 + i)}. ${option}</button>`).join(''); answers.querySelectorAll('button').forEach((button) => button.addEventListener('click', () => { answers.querySelectorAll('button').forEach((b) => b.classList.remove('selected')); button.classList.add('selected'); q.selected = Number(button.dataset.answer); })); testModal.querySelector('.test-progress span').style.width = `${(testState.index / testState.questions.length) * 100}%`; }
testModal?.querySelector('.test-next')?.addEventListener('click', () => { if (testState.questions[testState.index].selected === 0) testState.score += 1; if (++testState.index >= testState.questions.length) finishTest(); else renderQuestion(); });
function finishTest() { clearInterval(testState.timer); testModal.querySelector('.test-run').hidden = true; testModal.querySelector('.test-result').hidden = false; testModal.querySelector('.result-score').textContent = `${testState.score} / ${testState.questions.length} ta to‘g‘ri javob — ${testState.score * 20} ball`; localStorage.setItem('brainbattle-last-score', String(testState.score * 20)); let download = testModal.querySelector('.certificate-download'); if (!download) { download = document.createElement('button'); download.className = 'primary-btn certificate-download'; download.textContent = 'Sertifikatni yuklab olish ↓'; testModal.querySelector('.test-result').insertBefore(download, testModal.querySelector('.test-again')); } download.onclick = () => { const certificate = `BrainBattle sertifikati\nNatija: ${testState.score}/${testState.questions.length}\nBall: ${testState.score * 20}\nSana: ${new Date().toLocaleDateString('uz-UZ')}`; const blob = new Blob([certificate], {type: 'text/plain'}); const link = document.createElement('a'); link.href = URL.createObjectURL(blob); link.download = 'brainbattle-sertifikat.txt'; link.click(); URL.revokeObjectURL(link.href); }; }
testModal?.querySelector('.test-again')?.addEventListener('click', () => { testModal.querySelector('.test-result').hidden = true; testModal.querySelector('.test-start').hidden = false; });
quizModal?.querySelectorAll('.quiz-options button').forEach((option) => {
  option.addEventListener('click', () => {
    const correct = option.textContent === 'Ekstremum nuqta';
    option.classList.add(correct ? 'correct' : 'wrong');
    const feedback = quizModal.querySelector('.quiz-feedback');
    feedback.textContent = correct ? 'To‘g‘ri javob! +50 ball 🎉' : 'Bu safar xato. Keyingi savolda omad!';
    feedback.className = `quiz-feedback ${correct ? 'success' : 'error'}`;
  });
});

const countdown = document.querySelector('.countdown');
if (countdown) {
  let remaining = (2 * 24 * 60) + (14 * 60) + 36;
  const updateCountdown = () => {
    const values = [Math.floor(remaining / 1440), Math.floor((remaining % 1440) / 60), remaining % 60];
    countdown.querySelectorAll('strong').forEach((el, index) => { el.textContent = String(values[index]).padStart(2, '0'); });
    remaining = Math.max(0, remaining - 1);
  };
  updateCountdown();
  setInterval(updateCountdown, 60000);
}
