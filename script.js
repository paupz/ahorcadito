(() => {
  const MAX_TRIES = 6;
  const WORDS = [
    "JAVASCRIPT","COMPUTADORA","GATO","MUSICA","PLANETA","ESTUDIANTE",
    "PROGRAMA","TECLADO","PANTALLA","INTERNET","AMIGOS","MISTERIO"
  ];

  // DOM
  const canvas = document.getElementById("hangmanCanvas");
  const ctx = canvas.getContext("2d");
  const triesLeftEl = document.getElementById("triesLeft");
  const usedLettersEl = document.getElementById("usedLetters");
  const wordDisplay = document.getElementById("wordDisplay");
  const keyboard = document.getElementById("keyboard");
  const newGameBtn = document.getElementById("newGameBtn");
  const chooseWordBtn = document.getElementById("chooseWordBtn");

  // Modals
  const setupModal = document.getElementById("setupModal");
  const customWordInput = document.getElementById("customWordInput");
  const toggleVisibility = document.getElementById("toggleVisibility");
  const setupStart = document.getElementById("setupStart");
  const setupCancel = document.getElementById("setupCancel");
  const setupError = document.getElementById("setupError");

  const resultModal = document.getElementById("resultModal");
  const resultCard  = document.getElementById("resultCard");
  const resultText  = document.getElementById("resultText");
  const resultTitle = document.getElementById("resultTitle");
  const resultIcon  = document.getElementById("resultIcon");
  const confettiBox = document.getElementById("confetti");
  const againBtn = document.getElementById("againBtn");
  const rematchBtn = document.getElementById("rematchBtn");
  const resultChooseBtn = document.getElementById("resultChooseBtn");

  // Estado
  let secret = "";
  let revealed = [];
  let wrongs = 0;
  let used = new Set();
  let lastSecretUsed = "";

  // Utils
  const pickWord = () => WORDS[Math.floor(Math.random()*WORDS.length)];
  const removeDiacriticsKeepEnye = (s) =>
    s.replace(/[ÁÀÂÄÃ]/g,"A").replace(/[ÉÈÊË]/g,"E")
     .replace(/[ÍÌÎÏ]/g,"I").replace(/[ÓÒÔÖÕ]/g,"O")
     .replace(/[ÚÙÛÜ]/g,"U")
     .replace(/[áàâäã]/g,"A").replace(/[éèêë]/g,"E")
     .replace(/[íìîï]/g,"I").replace(/[óòôöõ]/g,"O")
     .replace(/[úùûü]/g,"U");
  function sanitizeInput(raw){
    let up = raw.toUpperCase().trim();
    up = removeDiacriticsKeepEnye(up);
    return up.replace(/[^A-ZÑ ]/g, "").replace(/\s{2,}/g, " ");
  }

  // Confetti simple
  function launchConfetti(){
    confettiBox.innerHTML = "";
    const colors = ["#ffffff","#fde047","#60a5fa","#34d399","#f472b6","#fb923c"];
    const N = 40;
    for (let i=0;i<N;i++){
      const s = document.createElement("span");
      const left = Math.random()*100;
      const delay = Math.random()*0.4;
      const dur = 1.2 + Math.random()*0.6;
      const color = colors[Math.floor(Math.random()*colors.length)];
      const rotate = Math.floor(Math.random()*360);
      s.style.position="absolute";
      s.style.top="-10px";
      s.style.left = left + "%";
      s.style.width="8px"; s.style.height="14px"; s.style.borderRadius="2px";
      s.style.background = color; s.style.opacity="0.95";
      s.style.animation = `fall ${dur}s linear ${delay}s forwards, spin ${dur}s linear ${delay}s forwards`;
      s.style.transform = `rotate(${rotate}deg)`;
      confettiBox.appendChild(s);
    }
  }

  // Render palabra
  function renderWord(){
    wordDisplay.innerHTML = "";
    revealed.forEach(ch => {
      const span = document.createElement("span");
      span.textContent = ch === "_" ? "—" : ch;
      wordDisplay.appendChild(span);
    });
  }

  // Teclado
  const LETTERS = "ABCDEFGHIJKLMNÑOPQRSTUVWXYZ".split("");
  function buildKeyboard(){
    keyboard.innerHTML = "";
    LETTERS.forEach(l => {
      const btn = document.createElement("button");
      btn.className = "key";
      btn.textContent = l;
      btn.dataset.letter = l;
      btn.addEventListener("click", () => onGuess(l, btn));
      keyboard.appendChild(btn);
    });
  }

  function onGuess(letter, btn){
    if (used.has(letter)) return;
    used.add(letter);
    btn.disabled = true;
    usedLettersEl.textContent = [...used].join(", ");

    if (secret.includes(letter)){
      btn.classList.add("key-correct");
      for (let i=0;i<secret.length;i++)
        if (secret[i] === letter) revealed[i] = letter;
      renderWord();
      checkWin();
    } else {
      btn.classList.add("key-wrong");
      wrongs++;
      triesLeftEl.textContent = MAX_TRIES - wrongs;
      drawHangman(wrongs);
      checkLose();
    }
  }

  function disableAllKeys(){ keyboard.querySelectorAll("button").forEach(b=>b.disabled=true); }
  function enableAllKeys(){ keyboard.querySelectorAll("button").forEach(b=>{ b.disabled=false; b.classList.remove("key-correct","key-wrong"); }); }

  // Win / Lose (solo modal)
  function setResultVisual(win){
    resultCard.classList.remove("fail");
    if (win){
      resultIcon.innerHTML = `<path fill="currentColor" d="M9.5 16.2 5.8 12.5l1.4-1.4 2.3 2.3 5.3-5.3 1.4 1.4-6.7 6.7z"/>`;
    } else {
      resultCard.classList.add("fail");
      resultIcon.innerHTML = `<path fill="currentColor" d="M7.8 7.8l8.4 8.4-1.4 1.4-8.4-8.4 1.4-1.4zm8.4 0-8.4 8.4-1.4-1.4 8.4-8.4 1.4 1.4z"/>`;
    }
  }
  function showResultModal(win){
    setResultVisual(win);
    resultTitle.textContent = win ? "¡Victoria!" : "Derrota";
    resultText.textContent  = win ? `¡Ganaste! La palabra era: ${secret}` : `Perdiste. La palabra era: ${secret}`;
    confettiBox.style.display = win ? "block" : "none";
    if (win) launchConfetti();
    resultModal.classList.add("show");
    resultModal.setAttribute("aria-hidden","false");
  }

  function checkWin(){ if (!revealed.includes("_")) { disableAllKeys(); showResultModal(true); } }
  function checkLose(){ if (wrongs >= MAX_TRIES){ revealed = Array.from(secret); renderWord(); disableAllKeys(); showResultModal(false);} }

  // Canvas
  function clearCanvas(){ ctx.clearRect(0,0,canvas.width,canvas.height); }
  function drawGallows(){
    ctx.lineWidth = 6; ctx.strokeStyle="#dbeafe";
    ctx.beginPath();
    ctx.moveTo(20,260); ctx.lineTo(220,260);
    ctx.moveTo(60,260); ctx.lineTo(60,30);
    ctx.lineTo(150,30); ctx.lineTo(150,60);
    ctx.stroke();
  }
  function drawHangman(step){
    ctx.lineWidth = 6; ctx.strokeStyle="#f8fafc";
    if (step>=1){ ctx.beginPath(); ctx.lineWidth=4; ctx.arc(150,86,22,0,Math.PI*2); ctx.stroke();}
    if (step>=2){ ctx.beginPath(); ctx.moveTo(150,108); ctx.lineTo(150,170); ctx.stroke();}
    if (step>=3){ ctx.beginPath(); ctx.moveTo(150,120); ctx.lineTo(120,150); ctx.stroke();}
    if (step>=4){ ctx.beginPath(); ctx.moveTo(150,120); ctx.lineTo(180,150); ctx.stroke();}
    if (step>=5){ ctx.beginPath(); ctx.moveTo(150,170); ctx.lineTo(125,210); ctx.stroke();}
    if (step>=6){ ctx.beginPath(); ctx.moveTo(150,170); ctx.lineTo(175,210); ctx.stroke();
      ctx.lineWidth=2; ctx.beginPath();
      ctx.moveTo(142,78); ctx.lineTo(148,84); ctx.moveTo(148,78); ctx.lineTo(142,84);
      ctx.moveTo(152,78); ctx.lineTo(158,84); ctx.moveTo(158,78); ctx.lineTo(152,84);
      ctx.stroke();
    }
  }

  // Modales + flujo
  function openSetupModal(){
    setupModal.classList.add("show");
    setupModal.setAttribute("aria-hidden","false");
    customWordInput.value = "";
    setupError.classList.add("hidden");
    customWordInput.type = "password";
    toggleVisibility.checked = false;
    setTimeout(() => customWordInput.focus(), 50);
  }
  function closeSetupModal(){ setupModal.classList.remove("show"); setupModal.setAttribute("aria-hidden","true"); }
  function closeResultModal(){ resultModal.classList.remove("show"); resultModal.setAttribute("aria-hidden","true"); confettiBox.innerHTML=""; }

  function resetState(wordOverride=null){
    const base = (wordOverride && wordOverride.length >= 3) ? wordOverride : pickWord();
    secret = sanitizeInput(base);
    lastSecretUsed = secret;
    revealed = Array.from(secret).map(ch => (ch === " " ? " " : "_"));
    wrongs = 0; used = new Set();
    triesLeftEl.textContent = MAX_TRIES; usedLettersEl.textContent = "—";
    renderWord(); enableAllKeys(); clearCanvas(); drawGallows();
    closeSetupModal(); closeResultModal();
  }

  // Eventos
  function init(){
    buildKeyboard(); resetState();

    newGameBtn.addEventListener("click", () => resetState());
    chooseWordBtn.addEventListener("click", openSetupModal);
    setupCancel.addEventListener("click", closeSetupModal);
    toggleVisibility.addEventListener("change", e => { customWordInput.type = e.target.checked ? "text" : "password"; });
    setupStart.addEventListener("click", () => {
      const sanitized = sanitizeInput(customWordInput.value);
      if (sanitized.length < 3 || !/^[A-ZÑ ]+$/.test(sanitized)){ setupError.classList.remove("hidden"); return; }
      resetState(sanitized);
    });
    customWordInput.addEventListener("keyup", e => { if (e.key === "Enter") setupStart.click(); });

    againBtn.addEventListener("click", () => resetState());
    rematchBtn.addEventListener("click", () => resetState(lastSecretUsed));
    resultChooseBtn.addEventListener("click", () => { closeResultModal(); openSetupModal(); });

    window.addEventListener("keydown", (e) => {
      if (setupModal.classList.contains("show") || resultModal.classList.contains("show")) return;
      const key = e.key.toUpperCase();
      if (!/^[A-ZÑ]$/.test(key)) return;
      const btn = keyboard.querySelector(`button[data-letter="${key}"]`);
      if (btn && !btn.disabled) onGuess(key, btn);
    });
  }

  // Animaciones confetti (CSS-in-JS para compatibilidad)
  const style = document.createElement("style");
  style.textContent = `
    @keyframes fall{ to{ transform: translateY(420px) } }
    @keyframes spin{ to{ transform: translateY(420px) rotate(360deg) } }
  `;
  document.head.appendChild(style);

  init();
})();

