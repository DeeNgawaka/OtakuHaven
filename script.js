const menuToggle = document.getElementById('menu-toggle');
const siteNav = document.getElementById('site-nav');
const themeToggle = document.getElementById('theme-toggle');
const musicToggle = document.getElementById('music-toggle');
const contactForm = document.getElementById('contact-form');
const formMessage = document.getElementById('form-message');
const voteForm = document.getElementById('vote-form');
const voteMessage = document.getElementById('vote-message');
const animeList = document.getElementById('anime-list');
const quizList = document.getElementById('quiz-list');

let quizAudioContext = null;
let backgroundMusicContext = null;
let backgroundMusicGainNode = null;
let backgroundMusicTimer = null;
let isBackgroundMusicPlaying = false;

const getBackgroundMusicContext = () => {
  if (typeof window === 'undefined') {
    return null;
  }

  const AudioContextClass = window.AudioContext || window.webkitAudioContext;

  if (!AudioContextClass) {
    return null;
  }

  if (!backgroundMusicContext) {
    backgroundMusicContext = new AudioContextClass();
  }

  return backgroundMusicContext;
};

const playBackgroundMusicVoice = (audioContext, frequency, startAt, duration, type, gainAmount) => {
  if (!backgroundMusicGainNode) {
    return;
  }

  const oscillator = audioContext.createOscillator();
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(frequency, startAt);

  const gainNode = audioContext.createGain();
  gainNode.gain.setValueAtTime(0.0001, startAt);
  gainNode.gain.exponentialRampToValueAtTime(gainAmount, startAt + 0.05);
  gainNode.gain.exponentialRampToValueAtTime(0.0001, startAt + duration);

  oscillator.connect(gainNode);
  gainNode.connect(backgroundMusicGainNode);
  oscillator.start(startAt);
  oscillator.stop(startAt + duration);
};

const stopBackgroundMusic = (fadeOut = true) => {
  if (backgroundMusicTimer) {
    window.clearInterval(backgroundMusicTimer);
    backgroundMusicTimer = null;
  }

  if (backgroundMusicGainNode && backgroundMusicContext) {
    const now = backgroundMusicContext.currentTime;
    const currentValue = Math.max(backgroundMusicGainNode.gain.value, 0.0001);

    if (fadeOut) {
      backgroundMusicGainNode.gain.cancelScheduledValues(now);
      backgroundMusicGainNode.gain.setValueAtTime(currentValue, now);
      backgroundMusicGainNode.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
      window.setTimeout(() => {
        if (backgroundMusicGainNode) {
          backgroundMusicGainNode.disconnect();
          backgroundMusicGainNode = null;
        }
      }, 260);
    } else {
      backgroundMusicGainNode.disconnect();
      backgroundMusicGainNode = null;
    }
  }

  isBackgroundMusicPlaying = false;
};

const startBackgroundMusic = async () => {
  if (isBackgroundMusicPlaying) {
    return true;
  }

  const audioContext = getBackgroundMusicContext();

  if (!audioContext) {
    return false;
  }

  try {
    if (audioContext.state === 'suspended') {
      await audioContext.resume();
    }
  } catch {
    return false;
  }

  stopBackgroundMusic(false);

  backgroundMusicGainNode = audioContext.createGain();
  backgroundMusicGainNode.gain.setValueAtTime(0.0001, audioContext.currentTime);
  backgroundMusicGainNode.gain.exponentialRampToValueAtTime(0.08, audioContext.currentTime + 0.3);
  backgroundMusicGainNode.connect(audioContext.destination);

  const progression = [
    [261.63, 329.63, 392.0],
    [220.0, 261.63, 329.63],
    [196.0, 246.94, 293.66],
    [220.0, 277.18, 329.63],
  ];
  const bpm = 92;
  const beatDuration = 60 / bpm;
  let step = 0;
  let beat = 0;

  const playBeat = () => {
    if (!backgroundMusicContext || !backgroundMusicGainNode) {
      return;
    }

    const now = backgroundMusicContext.currentTime;
    const chord = progression[step];

    chord.forEach((frequency) => {
      playBackgroundMusicVoice(backgroundMusicContext, frequency, now, beatDuration * 1.7, 'triangle', 0.018);
    });

    if (beat % 2 === 0) {
      playBackgroundMusicVoice(backgroundMusicContext, chord[0] / 2, now, beatDuration * 1.05, 'sine', 0.024);
    }

    if (beat % 4 === 2) {
      playBackgroundMusicVoice(backgroundMusicContext, chord[2] * 2, now, beatDuration * 0.72, 'triangle', 0.01);
    }

    beat += 1;

    if (beat % 4 === 0) {
      step = (step + 1) % progression.length;
    }
  };

  playBeat();
  backgroundMusicTimer = window.setInterval(playBeat, beatDuration * 1000);
  isBackgroundMusicPlaying = true;
  return true;
};

const updateMusicToggleUi = (isPlaying, audioSupported = true) => {
  if (!musicToggle) {
    return;
  }

  if (!audioSupported) {
    musicToggle.textContent = 'Music unavailable';
    musicToggle.disabled = true;
    musicToggle.classList.remove('is-playing');
    musicToggle.setAttribute('aria-pressed', 'false');
    return;
  }

  musicToggle.textContent = isPlaying ? 'Music: On' : 'Music: Off';
  musicToggle.classList.toggle('is-playing', isPlaying);
  musicToggle.setAttribute('aria-pressed', String(isPlaying));
};

const getQuizAudioContext = () => {
  if (typeof window === 'undefined') {
    return null;
  }

  const AudioContextClass = window.AudioContext || window.webkitAudioContext;

  if (!AudioContextClass) {
    return null;
  }

  if (!quizAudioContext) {
    quizAudioContext = new AudioContextClass();
  }

  if (quizAudioContext.state === 'suspended') {
    quizAudioContext.resume().catch(() => {});
  }

  return quizAudioContext;
};

const playQuizTone = (frequencies, duration, type, peakGain = 0.2, noteSpacing = 0.07, detune = 0) => {
  const audioContext = getQuizAudioContext();

  if (!audioContext) {
    return;
  }

  const now = audioContext.currentTime;
  const gainNode = audioContext.createGain();
  gainNode.gain.setValueAtTime(0.0001, now);
  gainNode.gain.exponentialRampToValueAtTime(peakGain, now + 0.015);
  gainNode.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  gainNode.connect(audioContext.destination);

  frequencies.forEach((frequency, index) => {
    const oscillator = audioContext.createOscillator();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, now + index * noteSpacing);
    oscillator.detune.setValueAtTime(detune, now + index * noteSpacing);
    oscillator.connect(gainNode);
    oscillator.start(now + index * noteSpacing);
    oscillator.stop(now + duration);
  });
};

const playCorrectAnswerSound = () => {
  playQuizTone([659.25, 783.99, 1046.5, 1318.51], 0.52, 'triangle', 0.26, 0.055);
  playQuizTone([1318.51, 1567.98], 0.34, 'sine', 0.12, 0.08, 6);
};

const playIncorrectAnswerSound = () => {
  playQuizTone([392, 293.66], 0.62, 'square', 0.18, 0.26, -12);
  playQuizTone([196, 146.83], 0.68, 'sine', 0.12, 0.26, -20);
};

const animePosters = [
  {
    title: 'Fullmetal Alchemist: Brotherhood',
    image: 'https://i.pinimg.com/1200x/c7/f5/d1/c7f5d1be7cb6fa61b9ba842a38e4de07.jpg',
    plot: 'Two brothers use alchemy to recover what they lost, but their journey becomes a battle over sacrifice, morality, and the cost of power.',
  },
  {
    title: 'Attack on Titan',
    image: 'https://i.pinimg.com/736x/67/b6/90/67b690140f09b858dd942c7a35e434e2.jpg',
    plot: 'Humanity survives behind walls while giant Titans threaten its future, forcing Eren and his friends to uncover the truth behind their world.',
  },
  {
    title: 'Steins;Gate',
    image: 'https://i.pinimg.com/736x/41/b6/65/41b665a206b1d02f074d79c03d70fa50.jpg',
    plot: 'A group of friends experiment with time travel through a phone-powered microwave, leading to a tense and emotional race against fate.',
  },
  {
    title: 'Hunter x Hunter',
    image: 'https://i.pinimg.com/736x/b9/ef/0a/b9ef0ae3b860fd287e907491fddd560c.jpg',
    plot: 'Gon sets out to find his father and becomes immersed in a dangerous world of hunters, Nen power, and powerful rivals.',
  },
  {
    title: 'Cowboy Bebop',
    image: 'https://i.pinimg.com/1200x/72/78/2b/72782b4ae8728de96e3890e71bc94b27.jpg',
    plot: 'The Bebop crew travels through space taking on bounty jobs while drifting through stories about loss, love, and redemption.',
  },
  {
    title: 'Death Note',
    image: 'https://i.pinimg.com/736x/bb/44/d5/bb44d5f438ebc82ca96b8a2cec1871eb.jpg',
    plot: 'A gifted student discovers a notebook that can kill anyone whose name is written in it, setting off a cat-and-mouse battle of intellect and morality.',
  },
  {
    title: 'One Piece',
    image: 'https://i.pinimg.com/736x/b2/1c/e0/b21ce038ec8389ce19adc51e825da1ff.jpg',
    plot: 'Luffy sails the grand seas in search of the legendary treasure, building a crew of dreamers and facing monsters, empires, and destiny.',
  },
  {
    title: 'Demon Slayer: Kimetsu no Yaiba',
    image: 'https://i.pinimg.com/736x/79/de/10/79de10e589c7479c17b3cad6846da1c5.jpg',
    plot: 'Tanjiro joins the Demon Slayer Corps to protect his sister and defeat horrifying demons connected to the tragedy of his family.',
  },
  {
    title: 'Jujutsu Kaisen',
    image: 'https://i.pinimg.com/1200x/99/ef/83/99ef837028463d4f940b63c2b288222b.jpg',
    plot: 'Yuji gets dragged into the world of cursed spirits after swallowing a dangerous object, becoming part of a fierce supernatural fight.',
  },
  {
    title: 'Vinland Saga',
    image: 'https://i.pinimg.com/736x/f6/0d/04/f60d04e09f4ca00ba1ff203274e737b9.jpg',
    plot: 'Thorfinn survives the brutality of war and slowly transforms his hunger for vengeance into a deeper quest for peace and purpose.',
  },
  {
    title: 'Frieren: Beyond Journey\'s End',
    image: 'https://i.pinimg.com/736x/4e/93/96/4e9396bf5b4fc00b4d7f8a55d09fd9c6.jpg',
    plot: 'After a legendary quest ends, an elf mage reflects on the fleeting nature of time and the emotional weight of memories shared with friends.',
  },
  {
    title: 'Solo Leveling',
    image: 'https://i.pinimg.com/736x/6c/59/5a/6c595a920fb854522ebb1f36ac09514c.jpg',
    plot: 'A weak hunter is reborn with extraordinary power and enters a dangerous world where monsters and rankings decide survival.',
  },
  {
    title: 'Code Geass: Lelouch of the Rebellion',
    image: 'https://i.pinimg.com/736x/58/2a/dd/582add3edf1cd845fec143ea3af9cb6f.jpg',
    plot: 'Lelouch gains a powerful ability that lets him control others and uses it to lead a rebellion against an empire in a story full of strategy and sacrifice.',
  },
  {
    title: 'Tokyo Ghoul',
    image: 'https://i.pinimg.com/736x/2b/bf/b0/2bbfb0eaa83aa89eb8487547bbbc8b18.jpg',
    plot: 'Kaneki is pulled into the terrifying world of ghouls, forcing him to balance his humanity with a violent new reality of survival.',
  },
  {
    title: 'Naruto / Naruto Shippuden',
    image: 'https://i.pinimg.com/1200x/46/8b/ac/468baccda1af6b7abc94e6740708c5a5.jpg',
    plot: 'Naruto grows from an underestimated outcast into a heroic ninja, mastering friendship, perseverance, and the burden of protecting his village.',
  },
  {
    title: 'Bleach',
    image: 'https://i.pinimg.com/736x/a4/ab/91/a4ab910abacbc21761ae5658cbaa50c5.jpg',
    plot: 'Ichigo becomes a Soul Reaper after gaining supernatural powers, fighting spirits and villains while protecting the living and the dead.',
  },
  {
    title: 'My Hero Academia',
    image: 'https://i.pinimg.com/736x/a5/3e/da/a53edaba0ff3d66a29c1cc6021fb6375.jpg',
    plot: 'Izuku Midoriya trains to become a hero in a society powered by Quirks, learning courage while facing escalating threats and hard truths.',
  },
  {
    title: 'Kakegurui',
    image: 'https://i.pinimg.com/736x/13/99/4b/13994b9e56b1359e1ffdad9d0375f43c.jpg',
    plot: 'At a school where money and gambling decide status, Yumeko brings chaos and excitement with a fearless love of high-stakes games.',
  },
];

const quizQuestions = [
  {
    title: 'Fullmetal Alchemist: Brotherhood',
    question: "What is the primary material component required to create a true Philosopher's Stone?",
    options: ['Pure Gold', 'Human Souls', 'Dragon Scales', 'Red Water'],
    answer: 'Human Souls',
    hint: 'It involves a dark secret and the ultimate sacrifice of living beings.',
  },
  {
    title: 'Attack on Titan',
    question: 'Which of the Nine Titans was originally inherited by Eren Yeager before he obtained the Founding Titan?',
    options: ['Colossus Titan', 'Female Titan', 'Attack Titan', 'Cart Titan'],
    answer: 'Attack Titan',
    hint: 'It is the very first Titan Eren transforms into when the walls are breached.',
  },
  {
    title: 'Steins;Gate',
    question: 'What is the name of the modified microwave time-travel device invented by Rintaro Okabe and his lab members?',
    options: ['Time Leaper', 'Chrono Trigger', 'Phone Microwave (name subject to change)', 'DeLorean'],
    answer: 'Phone Microwave (name subject to change)',
    hint: 'A common kitchen appliance connected to a mobile phone that sends text messages into the past.',
  },
  {
    title: 'Hunter x Hunter',
    question: 'What is the specific type of Nen ability possessed by the protagonist, Gon Freecss?',
    options: ['Manipulation', 'Conjuration', 'Transmutation', 'Enhancement'],
    answer: 'Enhancement',
    hint: 'Gon is simple-minded and focused on amplifying his natural physical strength.',
  },
  {
    title: 'Cowboy Bebop',
    question: 'What is the name of the large spaceship captained by the bounty hunter crew and owned by Jet Black?',
    options: ['Swordfish II', 'Bebop', 'Hammerhead', 'Red Tail'],
    answer: 'Bebop',
    hint: 'The name of the ship shares its title with the series itself.',
  },
  {
    title: 'Death Note',
    question: 'What is the name of the Shinigami who intentionally drops the Death Note into the human world?',
    options: ['Ryuk', 'Rem', 'Sidoh', 'Gelus'],
    answer: 'Ryuk',
    hint: 'This Shinigami has a massive addiction to juicy, red human apples.',
  },
  {
    title: 'One Piece',
    question: 'Which specific Devil Fruit did Monkey D. Luffy accidentally eat as a child?',
    options: ['Mera Mera no Mi', 'Ope Ope no Mi', 'Gomu Gomu no Mi', 'Hito Hito no Mi'],
    answer: 'Gomu Gomu no Mi',
    hint: 'The fruit that turns his body into rubber.',
  },
  {
    title: 'Demon Slayer: Kimetsu no Yaiba',
    question: 'Which specific Breathing Style does Zenitsu Agatsuma master?',
    options: ['Water Breathing', 'Thunder Breathing', 'Flame Breathing', 'Wind Breathing'],
    answer: 'Thunder Breathing',
    hint: 'His blindingly fast strikes are accompanied by yellow lightning.',
  },
  {
    title: 'Jujutsu Kaisen',
    question: 'What is the name of the highly skilled, corporate-hating, Grade 1 Sorcerer who mentors Yuji Itadori?',
    options: ['Satoru Gojo', 'Kento Nanami', 'Megumi Fushiguro', 'Suguru Geto'],
    answer: 'Kento Nanami',
    hint: 'He famously gains a boost in cursed energy when he is forced to work overtime.',
  },
  {
    title: 'Vinland Saga',
    question: 'Who is the ambitious and cunning young Danish prince that Thorfinn crosses paths with during the prologue?',
    options: ['Canute', 'Thorkell', 'Askeladd', 'Sweyn'],
    answer: 'Canute',
    hint: 'He starts as a timid, quiet prince before transforming into a ruthless ruler.',
  },
  {
    title: 'Frieren: Beyond Journey\'s End',
    question: 'How long was Frieren and her hero party\'s original journey to defeat the Demon King?',
    options: ['1 year', '5 years', '10 years', '50 years'],
    answer: '10 years',
    hint: 'This exact length of time is highlighted at the very start of the series.',
  },
  {
    title: 'Solo Leveling',
    question: 'What is the designation given to Sung Jin-woo by the Hunter\'s Association when he is ranked as the weakest hunter in the world?',
    options: ['E-Rank', 'D-Rank', 'C-Rank', 'F-Rank'],
    answer: 'E-Rank',
    hint: 'It is the lowest official rank a hunter can receive before his re-awakening.',
  },
  {
    title: 'Code Geass: Lelouch of the Rebellion',
    question: 'What is the specific power granted to Lelouch vi Britannia by the mysterious girl named C.C.?',
    options: ['Geass of Mind Reading', 'Geass of Absolute Obedience', 'Geass of Precognition', 'Geass of Memory Erasure'],
    answer: 'Geass of Absolute Obedience',
    hint: 'It allows him to command anyone to do absolutely anything through eye contact.',
  },
  {
    title: 'Naruto / Naruto Shippuden',
    question: 'Which Tailed Beast was sealed inside Naruto Uzumaki on the day of his birth?',
    options: ['One-Tails (Shukaku)', 'Eight-Tails (Gyuki)', 'Nine-Tails (Kurama)', 'Two-Tails (Matatabi)'],
    answer: 'Nine-Tails (Kurama)',
    hint: 'The massive orange fox spirit that originally attacked the Hidden Leaf Village.',
  },
  {
    title: 'Bleach',
    question: 'What is the name of the Zanpakuto (Soul Reaper sword) wielded by Ichigo Kurosaki?',
    options: ['Zangetsu', 'Senbonzakura', 'Kyoka Suigetsu', 'Hyorinmaru'],
    answer: 'Zangetsu',
    hint: 'The name of this large cleaver-like blade translates to "Slicing Moon."',
  },
  {
    title: 'My Hero Academia',
    question: 'What is the name of the dual-element Quirk possessed by Shoto Todoroki?',
    options: ['One For All', 'Explosion', 'Half-Cold Half-Hot', 'Hellflame'],
    answer: 'Half-Cold Half-Hot',
    hint: 'It lets him generate ice from his right side and fire from his left side.',
  },
  {
    title: 'Kakegurui',
    question: 'What is the name of the gambling-obsessed protagonist who transfers into Hyakkaou Private Academy?',
    options: ['Mary Saotome', 'Yumeko Jabami', 'Kirari Momobami', 'Ririka Momobami'],
    answer: 'Yumeko Jabami',
    hint: 'She doesn\'t care about winning money; she just craves the absolute thrill of high-stakes risk.',
  },
];

if (animeList) {
  animePosters.forEach((anime) => {
    const card = document.createElement('article');
    card.className = 'anime-poster-card';
    card.setAttribute('role', 'button');
    card.setAttribute('tabindex', '0');
    card.setAttribute('aria-label', `Show plot overview for ${anime.title}`);
    card.style.backgroundImage = `linear-gradient(180deg, rgba(10, 14, 30, 0.1), rgba(10, 14, 30, 0.82)), url(${anime.image})`;

    const content = document.createElement('div');
    content.className = 'anime-poster-content';

    const titleElement = document.createElement('h3');
    titleElement.textContent = anime.title;

    const hint = document.createElement('span');
    hint.className = 'anime-poster-hint';
    hint.textContent = 'Click for plot';

    const overview = document.createElement('p');
    overview.className = 'anime-poster-overview';
    overview.textContent = anime.plot;
    overview.hidden = true;

    content.append(titleElement, hint, overview);
    card.appendChild(content);
    animeList.appendChild(card);

    const toggleOverview = () => {
      const willOpen = !card.classList.contains('is-open');
      card.classList.toggle('is-open', willOpen);
      overview.hidden = !willOpen;
      hint.textContent = willOpen ? 'Click to hide plot' : 'Click for plot';
    };

    card.addEventListener('click', toggleOverview);
    card.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        toggleOverview();
      }
    });
  });
}

document.querySelectorAll('#featured .anime-card').forEach((card) => {
  const panel = card.querySelector('.fan-favourite-panel');

  const togglePanel = () => {
    const willOpen = !card.classList.contains('is-open');
    card.classList.toggle('is-open', willOpen);
    card.setAttribute('aria-expanded', String(willOpen));
    if (panel) {
      panel.hidden = !willOpen;
    }
  };

  card.addEventListener('click', togglePanel);
  card.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      togglePanel();
    }
  });
});

if (quizList) {
  let currentQuestionIndex = 0;
  let isTransitioning = false;
  let score = 0;
  let timerId = null;
  let timerWaitingForAnswer = false;
  let hasQuizStarted = false;
  let currentQuestionItem = null;
  let timeLeft = 15;
  const questionTimeLimit = 15;

  const article = document.createElement('article');
  article.className = 'quiz-card';

  const scoreCard = document.createElement('div');
  scoreCard.className = 'quiz-score-card';

  const progressTrack = document.createElement('div');
  progressTrack.className = 'quiz-progress';

  const progressFill = document.createElement('div');
  progressFill.className = 'quiz-progress-fill';
  progressTrack.appendChild(progressFill);

  const scoreLabel = document.createElement('span');
  scoreLabel.className = 'quiz-score-label';
  scoreLabel.textContent = 'Score';

  const scoreValue = document.createElement('strong');
  scoreValue.className = 'quiz-score-value';
  scoreValue.textContent = `0 / ${quizQuestions.length}`;

  scoreCard.append(scoreLabel, scoreValue);

  const timerCard = document.createElement('div');
  timerCard.className = 'quiz-timer-card';

  const timerLabel = document.createElement('span');
  timerLabel.className = 'quiz-timer-label';
  timerLabel.textContent = 'Time';

  const timerValue = document.createElement('strong');
  timerValue.className = 'quiz-timer-value';
  timerValue.textContent = `${questionTimeLimit}s`;

  const timerResetButton = document.createElement('button');
  timerResetButton.type = 'button';
  timerResetButton.className = 'btn-secondary quiz-timer-reset';
  timerResetButton.textContent = 'Reset timer';
  timerResetButton.setAttribute('aria-label', 'Reset and pause question timer');

  timerCard.append(timerLabel, timerValue, timerResetButton);

  const timerTrack = document.createElement('div');
  timerTrack.className = 'quiz-timer';

  const timerFill = document.createElement('div');
  timerFill.className = 'quiz-timer-fill';
  timerTrack.appendChild(timerFill);

  const stepLabel = document.createElement('p');
  stepLabel.className = 'quiz-step';

  const title = document.createElement('h3');

  const prompt = document.createElement('p');
  prompt.className = 'quiz-question';

  const options = document.createElement('div');
  options.className = 'quiz-options';

  const hintButton = document.createElement('button');
  hintButton.type = 'button';
  hintButton.className = 'btn-secondary quiz-button';
  hintButton.textContent = 'Show hint';

  const answer = document.createElement('p');
  answer.className = 'quiz-answer';
  answer.hidden = true;

  const hint = document.createElement('p');
  hint.className = 'quiz-hint';
  hint.hidden = true;

  const startButton = document.createElement('button');
  startButton.type = 'button';
  startButton.className = 'btn-primary quiz-start-button';
  startButton.textContent = 'Start quiz';

  const clearQuizTimer = () => {
    if (timerId) {
      window.clearInterval(timerId);
      timerId = null;
    }
  };

  const updateTimerDisplay = () => {
    timerValue.textContent = `${timeLeft}s`;
    timerFill.style.width = `${(timeLeft / questionTimeLimit) * 100}%`;
    timerCard.classList.toggle('is-warning', timeLeft <= 5);
  };

  const setTimerWaitingState = (isWaiting) => {
    timerWaitingForAnswer = isWaiting;
    timerCard.classList.toggle('is-paused', isWaiting);
  };

  const clearQuizFlash = () => {
    article.classList.remove('is-correct', 'is-incorrect', 'is-timeup');
  };

  const renderStartScreen = () => {
    clearQuizTimer();
    clearQuizFlash();
    setTimerWaitingState(false);

    stepLabel.textContent = 'Trivia challenge';
    title.textContent = 'Ready to begin?';
    prompt.textContent = 'Press Start quiz when you are ready. The timer will only begin after you start.';
    options.innerHTML = '';
    hint.hidden = true;
    answer.hidden = true;
    hintButton.hidden = true;
    timerCard.hidden = true;
    timerTrack.hidden = true;
    timerResetButton.hidden = true;
    startButton.hidden = false;
    scoreValue.textContent = `0 / ${quizQuestions.length}`;
    progressFill.style.width = '0%';
  };

  const showFinalScreen = () => {
    const scorePercent = Math.round((score / quizQuestions.length) * 100);

    clearQuizTimer();
    clearQuizFlash();
    setTimerWaitingState(false);
    stepLabel.textContent = 'Arcade run complete';
    title.textContent = scorePercent >= 70 ? 'Victory Screen' : 'Game Over';
    prompt.textContent = `Final score: ${score} / ${quizQuestions.length} (${scorePercent}%)`;
    options.innerHTML = '';
    hintButton.hidden = true;
    startButton.hidden = false;
    startButton.textContent = 'Start quiz';
    timerCard.hidden = true;
    timerResetButton.hidden = true;
    timerTrack.hidden = true;
    answer.hidden = false;
    answer.textContent = scorePercent >= 70
      ? 'You cleared the trivia challenge with style.'
      : 'Good run. Hit play again and chase a higher score.';
    hint.hidden = false;
    hint.textContent = scorePercent >= 70
      ? 'Result: Anime arcade champion unlocked.'
      : 'Result: Another run will level up your score.';
    progressFill.style.width = '100%';
    scoreValue.textContent = `${score} / ${quizQuestions.length}`;
  };

  const handleAnswer = (selectedOption, item) => {
    if (isTransitioning) {
      return;
    }

    isTransitioning = true;
    clearQuizTimer();
    setTimerWaitingState(false);

    const isTimedOut = selectedOption === null;
    const isCorrect = selectedOption === item.answer;

    if (!isTimedOut) {
      if (isCorrect) {
        playCorrectAnswerSound();
      } else {
        playIncorrectAnswerSound();
      }
    }

    if (isCorrect) {
      score += 1;
    }

    article.classList.add(isTimedOut ? 'is-timeup' : isCorrect ? 'is-correct' : 'is-incorrect');

    options.querySelectorAll('button').forEach((button) => {
      button.disabled = true;
      if (!isTimedOut && button.textContent === selectedOption) {
        button.classList.add(isCorrect ? 'correct' : 'incorrect');
      }
      if (button.textContent === item.answer) {
        button.classList.add('correct');
      }
    });

    answer.hidden = false;
    answer.textContent = isTimedOut ? `Time up! Answer: ${item.answer}` : `Answer: ${item.answer}`;
    hint.hidden = false;
    hint.textContent = `Hint: ${item.hint}`;
    hintButton.textContent = 'Hint shown';
    scoreValue.textContent = `${score} / ${quizQuestions.length}`;

    window.setTimeout(() => {
      currentQuestionIndex += 1;
      isTransitioning = false;
      clearQuizFlash();
      renderQuestion();
    }, 950);
  };

  const startQuizTimer = (item, shouldResetTime = true) => {
    clearQuizTimer();

    if (shouldResetTime) {
      timeLeft = questionTimeLimit;
    }

    updateTimerDisplay();

    timerId = window.setInterval(() => {
      timeLeft -= 1;
      updateTimerDisplay();

      if (timeLeft <= 0) {
        clearQuizTimer();
        handleAnswer(null, item);
      }
    }, 1000);
  };

  const renderQuestion = () => {
    const item = quizQuestions[currentQuestionIndex];
    currentQuestionItem = item || null;
    const progressPercent = item ? (currentQuestionIndex / quizQuestions.length) * 100 : 100;
    progressFill.style.width = `${progressPercent}%`;

    if (!item) {
      showFinalScreen();
      return;
    }

    clearQuizFlash();
    setTimerWaitingState(false);
    stepLabel.textContent = `Question ${currentQuestionIndex + 1} of ${quizQuestions.length}`;
    title.textContent = item.title;
    prompt.textContent = item.question;
    hintButton.hidden = false;
    timerCard.hidden = false;
    timerResetButton.hidden = false;
    timerTrack.hidden = false;
    startButton.hidden = true;
    startButton.textContent = 'Start quiz';
    hint.hidden = true;
    answer.hidden = true;
    hintButton.textContent = 'Show hint';
    scoreValue.textContent = `${score} / ${quizQuestions.length}`;
    options.innerHTML = '';

    item.options.forEach((option) => {
      const optionButton = document.createElement('button');
      optionButton.type = 'button';
      optionButton.className = 'quiz-option-button';
      optionButton.textContent = option;

      optionButton.addEventListener('click', () => {
        if (timerWaitingForAnswer) {
          setTimerWaitingState(false);
          startQuizTimer(item, false);
          answer.hidden = false;
          answer.textContent = 'Timer restarted. Select your answer again to lock it in.';
          return;
        }

        handleAnswer(option, item);
      });

      options.appendChild(optionButton);
    });

    startQuizTimer(item);
  };

  hintButton.addEventListener('click', () => {
    hint.hidden = !hint.hidden;
    hint.textContent = `Hint: ${quizQuestions[currentQuestionIndex].hint}`;
    hintButton.textContent = hint.hidden ? 'Show hint' : 'Hide hint';
  });

  timerResetButton.addEventListener('click', () => {
    if (isTransitioning || !quizQuestions[currentQuestionIndex]) {
      return;
    }

    clearQuizTimer();
    timeLeft = questionTimeLimit;
    updateTimerDisplay();
    setTimerWaitingState(true);
    startButton.hidden = false;
    startButton.textContent = 'Start quiz';
    answer.hidden = false;
    answer.textContent = 'Timer reset. Select an answer to start the timer again.';
  });

  startButton.addEventListener('click', () => {
    if (timerWaitingForAnswer && currentQuestionItem) {
      setTimerWaitingState(false);
      startQuizTimer(currentQuestionItem, false);
      startButton.hidden = true;
      answer.hidden = false;
      answer.textContent = 'Timer restarted. Select your answer to lock it in.';
      return;
    }

    hasQuizStarted = true;
    currentQuestionIndex = 0;
    isTransitioning = false;
    score = 0;
    renderQuestion();
  });

  article.append(
    scoreCard,
    timerCard,
    progressTrack,
    timerTrack,
    stepLabel,
    title,
    prompt,
    options,
    hint,
    answer,
    hintButton,
    startButton
  );
  quizList.appendChild(article);

  if (hasQuizStarted) {
    renderQuestion();
  } else {
    renderStartScreen();
  }
}

if (menuToggle && siteNav) {
  menuToggle.addEventListener('click', () => {
    const isOpen = siteNav.classList.toggle('open');
    menuToggle.setAttribute('aria-expanded', String(isOpen));
  });

  siteNav.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => {
      siteNav.classList.remove('open');
      menuToggle.setAttribute('aria-expanded', 'false');
    });
  });
}

if (themeToggle) {
  const savedTheme = localStorage.getItem('otaku-theme');

  if (savedTheme === 'light') {
    document.body.classList.add('light-theme');
  }

  themeToggle.addEventListener('click', () => {
    const isLightTheme = document.body.classList.toggle('light-theme');
    localStorage.setItem('otaku-theme', isLightTheme ? 'light' : 'dark');
  });
}

if (musicToggle) {
  const savedMusicState = localStorage.getItem('otaku-music-state') === 'on';
  updateMusicToggleUi(false, !!getBackgroundMusicContext());

  if (savedMusicState) {
    musicToggle.textContent = 'Music: Ready';
  }

  musicToggle.addEventListener('click', async () => {
    if (isBackgroundMusicPlaying) {
      stopBackgroundMusic();
      localStorage.setItem('otaku-music-state', 'off');
      updateMusicToggleUi(false);
      return;
    }

    const didStart = await startBackgroundMusic();

    if (!didStart) {
      updateMusicToggleUi(false, false);
      return;
    }

    localStorage.setItem('otaku-music-state', 'on');
    updateMusicToggleUi(true);
  });

  document.addEventListener('visibilitychange', () => {
    if (!backgroundMusicContext || backgroundMusicContext.state !== 'running') {
      return;
    }

    if (document.hidden && isBackgroundMusicPlaying) {
      backgroundMusicContext.suspend().catch(() => {});
    } else if (!document.hidden && isBackgroundMusicPlaying) {
      backgroundMusicContext.resume().catch(() => {});
    }
  });
}

if (contactForm && formMessage) {
  contactForm.addEventListener('submit', (event) => {
    event.preventDefault();

    const formData = new FormData(contactForm);
    const name = formData.get('name');
    const anime = formData.get('anime');
    const message = formData.get('message') || 'Thanks for sharing your anime thoughts.';

    formMessage.textContent = `Thanks ${name}! ${anime} is a great choice for an anime fan. “${message}”`;
    contactForm.reset();
  });
}

if (voteForm && voteMessage) {
  voteForm.addEventListener('submit', (event) => {
    event.preventDefault();

    const selected = voteForm.querySelector('input[name="anime-style"]:checked');

    if (selected) {
      voteMessage.textContent = `You selected: ${selected.value}. Great pick!`;
    } else {
      voteMessage.textContent = 'Please choose one anime style before voting.';
    }
  });
}

const eventVideoWrapper = document.querySelector('.event-video');
const eventVideoIframe = document.getElementById('event-video-player');

if (eventVideoWrapper && eventVideoIframe) {
  const fallbackVideoId = 'b-FBArwkSNM';
  const fallbackWatchUrl = `https://www.youtube.com/watch?v=${fallbackVideoId}`;
  let fallbackRendered = false;
  let isVideoInView = false;
  let youtubePlayer = null;
  let autoplayCheckTimer = null;
  let autoplayRetryTimer = null;
  let activateButton = null;

  const clearAutoplayCheckTimer = () => {
    if (autoplayCheckTimer) {
      window.clearTimeout(autoplayCheckTimer);
      autoplayCheckTimer = null;
    }
  };

  const clearAutoplayRetryTimer = () => {
    if (autoplayRetryTimer) {
      window.clearTimeout(autoplayRetryTimer);
      autoplayRetryTimer = null;
    }
  };

  const hideActivatePrompt = () => {
    if (!activateButton) {
      return;
    }

    activateButton.classList.add('is-hidden');
    activateButton.setAttribute('aria-hidden', 'true');
  };

  const showActivatePrompt = () => {
    if (fallbackRendered || !isVideoInView) {
      return;
    }

    if (!activateButton) {
      activateButton = document.createElement('button');
      activateButton.type = 'button';
      activateButton.className = 'event-video-activate is-hidden';
      activateButton.setAttribute('aria-label', 'Start featured event video playback');
      activateButton.innerHTML = '<span>Tap to play video</span>';
      activateButton.addEventListener('click', () => {
        playEventVideo(true);
      });
      eventVideoWrapper.appendChild(activateButton);
    }

    activateButton.classList.remove('is-hidden');
    activateButton.setAttribute('aria-hidden', 'false');
  };

  const playEventVideo = (fromUserGesture = false) => {
    if (!youtubePlayer || fallbackRendered) {
      return;
    }

    hideActivatePrompt();
    youtubePlayer.mute();
    youtubePlayer.playVideo();

    if (fromUserGesture) {
      clearAutoplayCheckTimer();
      clearAutoplayRetryTimer();
      return;
    }

    clearAutoplayCheckTimer();
    clearAutoplayRetryTimer();
    autoplayCheckTimer = window.setTimeout(() => {
      if (!youtubePlayer || fallbackRendered || !isVideoInView || !window.YT) {
        return;
      }

      const state = youtubePlayer.getPlayerState();
      if (state === window.YT.PlayerState.PLAYING) {
        return;
      }

      let attempts = 0;
      const maxAttempts = 3;

      const retryPlayback = () => {
        if (!youtubePlayer || fallbackRendered || !isVideoInView || !window.YT) {
          return;
        }

        const currentState = youtubePlayer.getPlayerState();
        if (currentState === window.YT.PlayerState.PLAYING) {
          clearAutoplayRetryTimer();
          hideActivatePrompt();
          return;
        }

        if (attempts >= maxAttempts) {
          showActivatePrompt();
          return;
        }

        attempts += 1;
        youtubePlayer.mute();
        youtubePlayer.playVideo();
        autoplayRetryTimer = window.setTimeout(retryPlayback, 700);
      };

      retryPlayback();
    }, 1200);
  };

  const pauseEventVideo = () => {
    if (!youtubePlayer || fallbackRendered) {
      return;
    }

    clearAutoplayCheckTimer();
    clearAutoplayRetryTimer();
    hideActivatePrompt();
    youtubePlayer.pauseVideo();
  };

  const renderVideoFallback = () => {
    if (fallbackRendered) {
      return;
    }

    clearAutoplayCheckTimer();
    clearAutoplayRetryTimer();
    fallbackRendered = true;
    eventVideoWrapper.classList.add('is-fallback');
    eventVideoWrapper.innerHTML = [
      `<a class="event-video-fallback" href="${fallbackWatchUrl}" target="_blank" rel="noopener noreferrer" style="background-image: url('https://i.ytimg.com/vi/${fallbackVideoId}/hqdefault.jpg');">`,
      '<span class="event-video-fallback-badge">Play on YouTube</span>',
      '</a>',
    ].join('');
  };

  const setupYouTubeApi = () =>
    new Promise((resolve, reject) => {
      if (window.YT && typeof window.YT.Player === 'function') {
        resolve();
        return;
      }

      const existingScript = document.querySelector('script[data-youtube-iframe-api="true"]');
      const previousReady = window.onYouTubeIframeAPIReady;

      window.onYouTubeIframeAPIReady = () => {
        if (typeof previousReady === 'function') {
          previousReady();
        }
        resolve();
      };

      if (existingScript) {
        window.setTimeout(() => {
          if (window.YT && typeof window.YT.Player === 'function') {
            resolve();
          }
        }, 1200);
        return;
      }

      const script = document.createElement('script');
      script.src = 'https://www.youtube.com/iframe_api';
      script.async = true;
      script.dataset.youtubeIframeApi = 'true';
      script.onerror = () => reject(new Error('Failed to load YouTube iframe API'));
      document.head.appendChild(script);
    });

  const visibilityObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        isVideoInView = entry.isIntersecting;

        if (isVideoInView) {
          playEventVideo();
        } else {
          pauseEventVideo();
        }
      });
    },
    {
      threshold: [0],
      rootMargin: '0px 0px -10% 0px',
    }
  );

  visibilityObserver.observe(eventVideoWrapper);

  setupYouTubeApi()
    .then(() => {
      if (!window.YT || typeof window.YT.Player !== 'function' || fallbackRendered) {
        return;
      }

      youtubePlayer = new window.YT.Player('event-video-player', {
        playerVars: {
          playsinline: 1,
          rel: 0,
          mute: 1,
        },
        events: {
          onReady: () => {
            if (isVideoInView) {
              playEventVideo();
            }
          },
          onStateChange: (event) => {
            if (!window.YT) {
              return;
            }

            if (event.data === window.YT.PlayerState.PLAYING) {
              clearAutoplayCheckTimer();
              clearAutoplayRetryTimer();
              hideActivatePrompt();
            }
          },
          onError: (event) => {
            if ([2, 5, 100, 101, 150, 153].includes(event.data)) {
              visibilityObserver.disconnect();
              renderVideoFallback();
            }
          },
        },
      });
    })
    .catch(() => {
      visibilityObserver.disconnect();
      renderVideoFallback();
    });
}

const cosplayTiles = Array.from(document.querySelectorAll('#gallery .gallery-item'));

if (cosplayTiles.length > 0) {
  const extractUrlFromBackground = (value) => {
    const match = value.match(/url\(["']?(.*?)["']?\)/);
    return match ? match[1] : '';
  };

  const cosplayImages = cosplayTiles
    .map((tile) => extractUrlFromBackground(window.getComputedStyle(tile).backgroundImage))
    .filter(Boolean);

  if (cosplayImages.length > 0) {
    let currentIndex = 0;

    const lightbox = document.createElement('div');
    lightbox.className = 'gallery-lightbox';
    lightbox.setAttribute('aria-hidden', 'true');

    const lightboxPanel = document.createElement('div');
    lightboxPanel.className = 'gallery-lightbox-panel';
    lightboxPanel.setAttribute('role', 'dialog');
    lightboxPanel.setAttribute('aria-modal', 'true');
    lightboxPanel.setAttribute('aria-label', 'Cosplay image viewer');

    const closeButton = document.createElement('button');
    closeButton.type = 'button';
    closeButton.className = 'lightbox-close';
    closeButton.setAttribute('aria-label', 'Close image viewer');
    closeButton.textContent = '×';

    const prevButton = document.createElement('button');
    prevButton.type = 'button';
    prevButton.className = 'lightbox-arrow lightbox-prev';
    prevButton.setAttribute('aria-label', 'Previous image');
    prevButton.textContent = '‹';

    const nextButton = document.createElement('button');
    nextButton.type = 'button';
    nextButton.className = 'lightbox-arrow lightbox-next';
    nextButton.setAttribute('aria-label', 'Next image');
    nextButton.textContent = '›';

    const image = document.createElement('img');
    image.className = 'lightbox-image';
    image.alt = 'Cosplay gallery image enlarged';

    const counter = document.createElement('p');
    counter.className = 'lightbox-counter';

    const updateLightbox = () => {
      image.src = cosplayImages[currentIndex];
      counter.textContent = `${currentIndex + 1} / ${cosplayImages.length}`;
    };

    const showLightbox = (startIndex) => {
      currentIndex = startIndex;
      updateLightbox();
      lightbox.classList.add('is-open');
      lightbox.setAttribute('aria-hidden', 'false');
      document.body.classList.add('lightbox-open');
      nextButton.focus();
    };

    const hideLightbox = () => {
      lightbox.classList.remove('is-open');
      lightbox.setAttribute('aria-hidden', 'true');
      document.body.classList.remove('lightbox-open');
    };

    const showPrevious = () => {
      currentIndex = (currentIndex - 1 + cosplayImages.length) % cosplayImages.length;
      updateLightbox();
    };

    const showNext = () => {
      currentIndex = (currentIndex + 1) % cosplayImages.length;
      updateLightbox();
    };

    prevButton.addEventListener('click', showPrevious);
    nextButton.addEventListener('click', showNext);
    closeButton.addEventListener('click', hideLightbox);

    lightbox.addEventListener('click', (event) => {
      if (event.target === lightbox) {
        hideLightbox();
      }
    });

    document.addEventListener('keydown', (event) => {
      if (!lightbox.classList.contains('is-open')) {
        return;
      }

      if (event.key === 'Escape') {
        hideLightbox();
      } else if (event.key === 'ArrowLeft') {
        showPrevious();
      } else if (event.key === 'ArrowRight') {
        showNext();
      }
    });

    cosplayTiles.forEach((tile, index) => {
      tile.setAttribute('role', 'button');
      tile.setAttribute('tabindex', '0');
      tile.setAttribute('aria-label', `Open cosplay image ${index + 1}`);

      tile.addEventListener('click', () => showLightbox(index));
      tile.addEventListener('keydown', (event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          showLightbox(index);
        }
      });
    });

    lightboxPanel.append(closeButton, prevButton, image, nextButton, counter);
    lightbox.appendChild(lightboxPanel);
    document.body.appendChild(lightbox);
  }
}
