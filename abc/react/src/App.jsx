import { useEffect, useRef, useState } from 'react';
import { api, asList } from './api.js';

const SUBJECTS = [
  ['matematika', 'Matematika'],
  ['fizika', 'Fizika'],
  ['kimyo', 'Kimyo'],
  ['ingliz_tili', 'Ingliz tili'],
  ['it', 'IT'],
];

const emptyAuth = { username: '', password: '', first_name: '', last_name: '' };

function App() {
  const [grade, setGrade] = useState('8');
  const [subject, setSubject] = useState('matematika');
  const [tests, setTests] = useState([]);
  const [schools, setSchools] = useState([]);
  const [testError, setTestError] = useState('');
  const [schoolError, setSchoolError] = useState('');
  const [loadingTests, setLoadingTests] = useState(true);
  const [studentName, setStudentName] = useState(localStorage.getItem('brainbattle-name') || '');
  const [token, setToken] = useState(localStorage.getItem('brainbattle-token') || '');
  const [profile, setProfile] = useState(null);
  const [teams, setTeams] = useState([]);
  const [teamError, setTeamError] = useState('');
  const [activeTest, setActiveTest] = useState(null);
  const [questionIndex, setQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState({});
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [quizPhase, setQuizPhase] = useState('');
  const [attempt, setAttempt] = useState(null);
  const [quizError, setQuizError] = useState('');
  const [authMode, setAuthMode] = useState('');
  const [authForm, setAuthForm] = useState(emptyAuth);
  const [authError, setAuthError] = useState('');
  const [authBusy, setAuthBusy] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [challenge, setChallenge] = useState(null);
  const [challengeError, setChallengeError] = useState('');
  const [playingChallenge, setPlayingChallenge] = useState(false);
  const startedChallenge = useRef(null);
  const [copied, setCopied] = useState(false);
  const challengeCode = new URLSearchParams(window.location.search).get('challenge');

  useEffect(() => {
    startedChallenge.current = null;
    setChallenge(null);
    if (!token || !challengeCode) return;
    let active = true;
    let timer;
    async function refreshChallenge() {
      try {
        const data = await api(`/challenges/${encodeURIComponent(challengeCode)}/`, { token });
        if (active) { setChallenge(data); setChallengeError(''); }
      } catch (error) {
        if (active) setChallengeError(error.message);
      } finally {
        if (active) timer = window.setTimeout(refreshChallenge, 5000);
      }
    }
    refreshChallenge();
    return () => { active = false; window.clearTimeout(timer); };
  }, [token, challengeCode]);

  useEffect(() => {
    if (challenge?.started_at && challenge.is_participant && challenge.your_score === null && startedChallenge.current !== challenge.code) {
      startedChallenge.current = challenge.code;
      startTest(challenge.test, true, challenge.remaining_seconds);
    }
  }, [challenge]);

  useEffect(() => {
    let active = true;
    setLoadingTests(true);
    setTestError('');
    const query = new URLSearchParams({ grade, subject });

    api(`/tests/?${query}`)
      .then((data) => {
        if (active) setTests(asList(data));
      })
      .catch((error) => {
        if (active) {
          setTests([]);
          setTestError(error.message);
        }
      })
      .finally(() => active && setLoadingTests(false));

    return () => { active = false; };
  }, [grade, subject]);

  useEffect(() => {
    let active = true;
    api('/schools/')
      .then((data) => {
        if (active) setSchools(asList(data));
      })
      .catch((error) => {
        if (active) setSchoolError(error.message);
      });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!token) {
      setProfile(null);
      setTeams([]);
      return;
    }

    let active = true;
    api('/profile/', { token })
      .then((data) => active && setProfile(data))
      .catch((error) => {
        if (!active) return;
        if (error.status === 401 || error.status === 403) {
          localStorage.removeItem('brainbattle-token');
          setToken('');
        } else {
          setTeamError(error.message);
        }
      });
    api('/teams/', { token })
      .then((data) => active && setTeams(asList(data)))
      .catch((error) => active && setTeamError(error.message));

    return () => { active = false; };
  }, [token]);

  useEffect(() => {
    if (!activeTest || quizPhase !== 'answering') return undefined;
    const timer = window.setInterval(() => {
      setSecondsLeft((seconds) => Math.max(0, seconds - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [activeTest, quizPhase]);

  useEffect(() => {
    if (quizPhase === 'answering' && secondsLeft === 0) submitAttempt();
  }, [secondsLeft, quizPhase]);

  async function loadTests() {
    setLoadingTests(true);
    setTestError('');
    const query = new URLSearchParams({ grade, subject });
    try {
      setTests(asList(await api(`/tests/?${query}`)));
    } catch (error) {
      setTests([]);
      setTestError(error.message);
    } finally {
      setLoadingTests(false);
    }
  }

  async function startTest(test, isChallenge = false, remainingSeconds = null) {
    setPlayingChallenge(isChallenge);
    setQuizError('');
    setAttempt(null);
    setActiveTest(test);
    setQuizPhase('loading');
    try {
      const detail = await api(`/tests/${test.id}/`);
      if (!detail.questions?.length) throw new Error('Bu testda hozircha savollar yo‘q.');
      setActiveTest(detail);
      setQuestionIndex(0);
      setAnswers({});
      setSecondsLeft(isChallenge ? Math.max(0, remainingSeconds ?? 0) : (detail.duration_minutes || 20) * 60);
      setQuizPhase('answering');
    } catch (error) {
      setQuizError(error.message);
      setQuizPhase('error');
    }
  }

  async function inviteFriend(test) {
    if (!token) { setAuthMode('login'); return; }
    try {
      const data = await api('/challenges/', { method: 'POST', token, body: JSON.stringify({ test: test.id }) });
      window.location.href = `${window.location.pathname}?challenge=${data.code}#duel`;
    } catch (error) { setChallengeError(error.message); }
  }

  async function joinChallenge() {
    try {
      setChallenge(await api(`/challenges/${challenge.code}/join/`, { method: 'POST', token }));
      setChallengeError('');
    } catch (error) { setChallengeError(error.message); }
  }

  async function submitAttempt() {
    if (!activeTest || quizPhase !== 'answering') return;
    setQuizPhase('sending');
    setQuizError('');
    localStorage.setItem('brainbattle-name', studentName.trim());
    try {
      const result = playingChallenge && challenge
        ? await api(`/challenges/${challenge.code}/`, {
          method: 'POST', token, body: JSON.stringify({ answers }),
        })
        : await api('/attempts/', {
        method: 'POST',
        token,
        body: JSON.stringify({
          test: activeTest.id,
          student_name: studentName.trim() || 'Anonim o‘quvchi',
          answers,
        }),
      });
      if ('your_score' in result) {
        setChallenge(result);
        setAttempt({ score: result.your_score, total: activeTest.questions.reduce((sum, question) => sum + question.points, 0) });
      } else setAttempt(result);
      setQuizPhase('result');
    } catch (error) {
      setQuizError(error.message);
      setQuizPhase('submit-error');
    }
  }

  function closeQuiz() {
    setActiveTest(null);
    setQuizPhase('');
    setQuizError('');
  }

  async function handleAuth(event) {
    event.preventDefault();
    setAuthBusy(true);
    setAuthError('');
    try {
      const endpoint = authMode === 'register' ? '/register/' : '/login/';
      const result = await api(endpoint, {
        method: 'POST',
        body: JSON.stringify(authMode === 'register' ? authForm : {
          username: authForm.username,
          password: authForm.password,
        }),
      });
      localStorage.setItem('brainbattle-token', result.token);
      setToken(result.token);
      if (authMode === 'register' && authForm.first_name) {
        setStudentName(authForm.first_name);
        localStorage.setItem('brainbattle-name', authForm.first_name);
      }
      setAuthMode('');
      setAuthForm(emptyAuth);
    } catch (error) {
      setAuthError(error.message);
    } finally {
      setAuthBusy(false);
    }
  }

  function logout() {
    localStorage.removeItem('brainbattle-token');
    setToken('');
  }

  const currentQuestion = activeTest?.questions?.[questionIndex];
  const questionCount = activeTest?.questions?.length || 0;
  const minutes = Math.floor(secondsLeft / 60);
  const seconds = String(secondsLeft % 60).padStart(2, '0');

  return (
    <>
      <header className="site-header">
        <a className="brand" href="#top" onClick={() => setMenuOpen(false)}>
          <span className="brand-mark">✦</span><span>Brain<span className="brand-accent">Battle</span></span>
        </a>
        <nav className={`nav-links ${menuOpen ? 'mobile-open' : ''}`}>
          <a href="#tests" onClick={() => setMenuOpen(false)}>Testlar</a>
          <a href="#reyting" onClick={() => setMenuOpen(false)}>Reyting</a>
          <a href="#jamoalar" onClick={() => setMenuOpen(false)}>Jamoalar</a>
        </nav>
        <div className="header-actions">
          {profile ? (
            <><span className="account-name">Salom, {profile.first_name || profile.username}</span><button className="ghost-btn" onClick={logout}>Chiqish</button></>
          ) : (
            <><button className="ghost-btn" onClick={() => { setAuthMode('login'); setAuthError(''); }}>Kirish</button><button className="primary-btn" onClick={() => { setAuthMode('register'); setAuthError(''); }}>Ro‘yxatdan o‘tish <span>→</span></button></>
          )}
        </div>
        <button className="menu-btn" aria-label="Menyu" aria-expanded={menuOpen} onClick={() => setMenuOpen(!menuOpen)}>☰</button>
      </header>

      <main id="top">
        {(challengeCode || challengeError) && <section className="section-shell duel-section" id="duel">
          <span className="section-kicker">DO‘STLAR BELLASHUVI</span>
          {!token ? <><p>Taklifni ochish uchun hisobingizga kiring yoki ro‘yxatdan o‘ting.</p><button className="primary-btn" onClick={() => setAuthMode('login')}>Kirish</button> <button className="outline-btn" onClick={() => setAuthMode('register')}>Ro‘yxatdan o‘tish</button></> : challengeError ? <p role="alert">{challengeError}</p> : challenge ? <>
            <h2>{challenge.test.title}</h2>
            <p>{challenge.creator}: {challenge.creator_score ?? 'kutilmoqda'} · {challenge.opponent || 'Do‘stingiz'}: {challenge.opponent_score ?? 'kutilmoqda'}</p>
            <p>{challenge.started_at ? 'Bellashuv boshlandi. Natijalar avtomatik yangilanadi.' : 'Do‘stingiz qo‘shilganda test ikkala o‘yinchi uchun boshlanadi.'}</p>
            <label>Taklif havolasi<input readOnly value={window.location.href.split('#')[0]} onFocus={(event) => event.target.select()} /></label>
            <button className="outline-btn" onClick={async () => { try { await navigator.clipboard.writeText(window.location.href.split('#')[0]); setCopied(true); } catch { setCopied(false); } }}>{copied ? 'Havola nusxalandi' : 'Havolani nusxalash'}</button>{' '}
            {challenge.creator_score !== null && challenge.opponent_score !== null && <p><strong>{challenge.creator_score === challenge.opponent_score ? 'Durrang!' : `${challenge.creator_score > challenge.opponent_score ? challenge.creator : challenge.opponent} g‘olib!`}</strong></p>}
            {!challenge.is_participant && <button className="primary-btn" onClick={joinChallenge}>Bellashuvga qo‘shilish →</button>}
            {challenge.is_participant && !challenge.started_at && <p>Do‘stingizni kutyapmiz…</p>}
            {challenge.your_score !== null && <button className="outline-btn" onClick={() => window.location.reload()}>Natijani yangilash</button>}
          </> : <p>Taklif yuklanmoqda…</p>}
        </section>}
        <section className="hero section-shell">
          <div className="hero-copy">
            <div className="eyebrow"><span className="live-dot" /> O‘ZBEKISTON MAKTABLARI UCHUN</div>
            <h1>Bilimingni sinovdan o‘tkaz. <em>Maktabingni</em> olg‘a boshlagin.</h1>
            <p>Fanlar bo‘yicha bilimingizni sinang, natijangizni saqlang va do‘stlaringizni bellashuvga chorlang.</p>
            <div className="hero-actions">
              <a className="primary-btn large" href="#tests">Test tanlash <span>↓</span></a>
              <a className="text-link" href="#reyting">Reytingni ko‘rish <span>↘</span></a>
            </div>
            <div className="hero-proof"><span><strong>{tests.length || '—'}</strong> ta mavjud test</span><span><strong>{schools.length || '—'}</strong> ta maktab reytingda</span></div>
          </div>
          <div className="hero-visual">
            <div className="hero-photo battle-illustration">
              <span className="battle-spark spark-one">✦</span>
              <span className="battle-spark spark-two">✧</span>
              <div className="illustration-orbit orbit-one" />
              <div className="illustration-orbit orbit-two" />
              <div className="illustration-center"><span>BB</span><small>BILIMLAR<br />JANGI</small></div>
            </div>
            <div className="battle-card live-test-card">
              <div className="battle-top"><span className="status-pill"><i /> Bilimlar maydoni</span><span className="dots">•••</span></div>
              <div className="battle-subject"><span className="subject-icon math">∑</span><div><strong>{tests[0]?.subject_name || 'Fan testi'}</strong><small>{tests[0] ? `${tests[0].grade}-sinf · ${tests[0].question_count} savol` : 'Testlarni yuklayapman'}</small></div></div>
              <div className="battle-score"><div><small>Sinf</small><strong>{grade}</strong></div><div className="vs">·</div><div className="opponent"><small>Mavjud maktab</small><strong>{schools.length}</strong></div></div>
              <div className="progress-line"><span style={{ width: tests.length ? '72%' : '12%' }} /></div>
              <div className="battle-meta"><span>↗ Jonli ma’lumot</span><span>{loadingTests ? 'Yuklanmoqda' : `${tests.length} ta test`}</span></div>
            </div>
            <div className="floating-tag tag-school"><span>🏆</span><div><small>Reyting</small><strong>{schools[0]?.name || 'Maktablar'}</strong></div></div>
            <div className="floating-tag tag-points"><strong>{schools[0]?.points ?? '—'}</strong><small>yetakchi balli</small></div>
          </div>
        </section>

        <section className="stats-strip"><div><strong>{tests.length}</strong><span>tanlangan testlar</span></div><div><strong>{schools.length}</strong><span>maktab</span></div><div><strong>{SUBJECTS.length}</strong><span>fan yo‘nalishi</span></div><div><strong>1 × 1</strong><span>do‘stlar bellashuvi</span></div></section>

        <section className="section-shell feature-section" id="tests">
          <div className="section-heading"><div><span className="section-kicker">TESTLAR</span><h2>O‘zingga mos <span>testni tanla.</span></h2></div><p>Sinf va fanni tanlang, bilimingizni sinang yoki do‘stingizni bellashuvga taklif qiling.</p></div>
          <div className="filter-bar">
            <label>Sinf<select value={grade} onChange={(event) => setGrade(event.target.value)}>{Array.from({ length: 11 }, (_, index) => <option key={index + 1} value={index + 1}>{index + 1}-sinf</option>)}</select></label>
            <label>Fan<select value={subject} onChange={(event) => setSubject(event.target.value)}>{SUBJECTS.map(([value, label]) => <option value={value} key={value}>{label}</option>)}</select></label>
            <label className="name-field">Ismingiz<input value={studentName} onChange={(event) => setStudentName(event.target.value)} maxLength={120} placeholder="Masalan, Ali" /></label>
          </div>
          {testError && <div className="api-alert" role="alert"><span>{testError}</span><button className="outline-btn" onClick={loadTests}>Qayta urinish</button></div>}
          {loadingTests ? <div className="empty-state"><span className="loading-mark" />Testlar yuklanmoqda…</div> : null}
          {!loadingTests && !testError && tests.length === 0 && <div className="empty-state">Tanlangan sinf va fan bo‘yicha test topilmadi.</div>}
          <div className="test-grid">
            {tests.map((test) => <article className="feature-card api-test-card" key={test.id}>
              <span className="card-number">{String(test.grade).padStart(2, '0')}</span>
              <div className="feature-icon">{test.subject === 'matematika' ? '∑' : test.subject === 'fizika' ? '◉' : test.subject === 'kimyo' ? '⚗' : test.subject === 'it' ? '⌘' : '文'}</div>
              <h3>{test.title}</h3>
              <p>{test.subject_name} · {test.grade}-sinf</p>
              <div className="test-card-meta"><span>{test.question_count} savol</span><span>{test.duration_minutes} daqiqa</span></div>
              <button className="text-action" onClick={() => startTest(test)}>Testni boshlash <span>↗</span></button>
              <button className="text-action" onClick={() => inviteFriend(test)}>Do‘stni taklif qilish <span>↗</span></button>
            </article>)}
          </div>
        </section>

        <section className="section-shell ranking-section" id="reyting">
          <div className="section-heading"><div><span className="section-kicker">MAKTABLAR REYTINGI</span><h2>Bugungi <span>yetakchilar.</span></h2></div><span className="live-label"><i /> Reyting</span></div>
          {schoolError && <div className="api-alert" role="alert"><span>{schoolError}</span><button className="outline-btn" onClick={() => window.location.reload()}>Yangilash</button></div>}
          <div className="ranking-table">
            <div className="table-head"><span>#</span><span>Maktab</span><span>G‘alabalar</span><span>Ball</span></div>
            {schools.slice(0, 10).map((school, index) => <div className={`rank-row ${index === 0 ? 'top-row' : ''}`} key={school.id}>
              <b>{index + 1}</b><span className="school-name"><i className={`school-badge badge-${index % 4}`}>{school.name?.charAt(0) || 'M'}</i><strong>{school.name}</strong></span><span>{school.wins}</span><strong>{Number(school.points).toLocaleString('uz-UZ')}</strong>
            </div>)}
            {!schoolError && schools.length === 0 && <div className="empty-state compact">Hozircha reytingda maktab yo‘q.</div>}
          </div>
        </section>

        <section className="section-shell team-section" id="jamoalar">
          <div className="section-heading"><div><span className="section-kicker">JAMOALAR</span><h2>Jamoang bilan <span>kuchliroq.</span></h2></div><p>Jamoalar ro‘yxatini ko‘rish uchun profilingizga kiring.</p></div>
          {!profile ? <div className="team-prompt"><span className="team-symbol">♟</span><div><strong>Jamoalaringiz shu yerda ko‘rinadi</strong><small>Avval ro‘yxatdan o‘ting yoki hisobingizga kiring.</small></div><button className="outline-btn" onClick={() => setAuthMode('login')}>Kirish</button></div> : teamError ? <div className="api-alert" role="alert">{teamError}</div> : teams.length ? <div className="team-list">{teams.map((team) => <article className="team-item" key={team.id}><span className="team-symbol">♟</span><div><strong>{team.name}</strong><small>{team.school_name || `Maktab #${team.school}`} · {team.members_count} a’zo</small></div><b>{Number(team.points).toLocaleString('uz-UZ')} ball</b></article>)}</div> : <div className="empty-state compact">Siz hali hech qaysi jamoaga qo‘shilmagansiz.</div>}
        </section>

        <section className="how-section" id="qanday"><div className="section-shell"><div className="section-heading"><div><span className="section-kicker">UCH OSON QADAM</span><h2>Jangga qo‘shilish <span>oson.</span></h2></div></div><div className="steps"><div className="step"><b>01</b><span className="step-icon">◎</span><h3>Testni tanlang</h3><p>Sinf va fanni belgilang, mos testni oching.</p></div><div className="step-line" /><div className="step"><b>02</b><span className="step-icon">♙</span><h3>Savollarga javob bering</h3><p>Javoblaringizni tanlab, testni yakunlang.</p></div><div className="step-line" /><div className="step"><b>03</b><span className="step-icon">✦</span><h3>Natijani saqlang</h3><p>Ballingiz serverda urinish sifatida qayd etiladi.</p></div></div></div></section>
      </main>

      <footer><div className="section-shell footer-inner"><a className="brand" href="#top"><span className="brand-mark">✦</span><span>Brain<span className="brand-accent">Battle</span></span></a><span>Bilimlar jangi endi boshlandi.</span><div><a href="#tests">Testlar</a><a href="#reyting">Reyting</a><a href="#jamoalar">Jamoalar</a></div></div></footer>

      {activeTest && <div className="quiz-modal open" role="dialog" aria-modal="true" aria-label={activeTest.title}>
        <div className="quiz-box test-dialog">
          <button className="quiz-close" aria-label="Yopish" onClick={closeQuiz}>×</button>
          {quizPhase === 'loading' && <div className="modal-state"><span className="loading-mark" /><h3>Test yuklanmoqda…</h3></div>}
          {quizPhase === 'answering' && currentQuestion && <>
            <span className="section-kicker">{activeTest.subject_name} · {activeTest.grade}-SINF</span>
            <div className="test-progress"><span style={{ width: `${((questionIndex + 1) / questionCount) * 100}%` }} /></div>
            <div className="test-run-top"><small>{questionIndex + 1} / {questionCount} savol</small><strong>{minutes}:{seconds}</strong></div>
            <h3 className="test-question">{currentQuestion.text}</h3>
            <div className="quiz-options">
              {Object.entries(currentQuestion.options || {}).map(([letter, text]) => <button className={answers[currentQuestion.id] === letter ? 'selected' : ''} key={letter} onClick={() => setAnswers((previous) => ({ ...previous, [currentQuestion.id]: letter }))}><b>{letter}</b>{text}</button>)}
            </div>
            <button className="primary-btn test-next" disabled={!answers[currentQuestion.id]} onClick={() => questionIndex + 1 < questionCount ? setQuestionIndex(questionIndex + 1) : submitAttempt()}>{questionIndex + 1 < questionCount ? 'Keyingi savol' : 'Testni yakunlash'} <span>→</span></button>
          </>}
          {quizPhase === 'sending' && <div className="modal-state"><span className="loading-mark" /><h3>Natijangiz saqlanmoqda…</h3></div>}
          {quizPhase === 'result' && <div className="modal-state result-state"><span className="result-mark">✓</span><span className="section-kicker">TEST YAKUNLANDI</span><h3>{attempt?.score} / {attempt?.total} ball</h3><p>{activeTest.title}</p><small>Natija serverda saqlandi.</small><button className="primary-btn" onClick={closeQuiz}>Yopish <span>→</span></button></div>}
          {quizPhase === 'error' && <div className="modal-state"><span className="error-mark">!</span><h3>Testni ochib bo‘lmadi</h3><p className="error-copy">{quizError}</p><button className="outline-btn" onClick={closeQuiz}>Yopish</button></div>}
          {quizPhase === 'submit-error' && <div className="modal-state"><span className="error-mark">!</span><h3>Natijani saqlab bo‘lmadi</h3><p className="error-copy">{quizError}</p><button className="primary-btn" onClick={() => { setQuizError(''); setQuizPhase('answering'); }}>Qayta urinish</button><button className="outline-btn" onClick={closeQuiz}>Yopish</button></div>}
        </div>
      </div>}

      {authMode && <div className="quiz-modal open" role="dialog" aria-modal="true" aria-label={authMode === 'register' ? 'Ro‘yxatdan o‘tish' : 'Kirish'}>
        <form className="quiz-box auth-dialog" onSubmit={handleAuth}>
          <button type="button" className="quiz-close" aria-label="Yopish" onClick={() => setAuthMode('')}>×</button>
          <span className="section-kicker">BRAINBATTLE PROFILI</span>
          <h3>{authMode === 'register' ? 'Hisob yaratish' : 'Hisobga kirish'}</h3>
          {authMode === 'register' && <><label>Ism<input required maxLength={80} value={authForm.first_name} onChange={(event) => setAuthForm({ ...authForm, first_name: event.target.value })} /></label><label>Familiya<input maxLength={80} value={authForm.last_name} onChange={(event) => setAuthForm({ ...authForm, last_name: event.target.value })} /></label></>}
          <label>Foydalanuvchi nomi<input required autoComplete="username" maxLength={150} value={authForm.username} onChange={(event) => setAuthForm({ ...authForm, username: event.target.value })} /></label>
          <label>Parol<input required type="password" autoComplete={authMode === 'register' ? 'new-password' : 'current-password'} minLength={6} value={authForm.password} onChange={(event) => setAuthForm({ ...authForm, password: event.target.value })} /></label>
          {authError && <p className="error-copy" role="alert">{authError}</p>}
          <button className="primary-btn auth-submit" disabled={authBusy}>{authBusy ? 'Kuting…' : authMode === 'register' ? 'Ro‘yxatdan o‘tish' : 'Kirish'} <span>→</span></button>
          <button type="button" className="auth-switch" onClick={() => { setAuthMode(authMode === 'register' ? 'login' : 'register'); setAuthError(''); }}>{authMode === 'register' ? 'Hisobingiz bormi? Kirish' : 'Yangi foydalanuvchimisiz? Ro‘yxatdan o‘tish'}</button>
        </form>
      </div>}
    </>
  );
}

export default App;
