"use strict";

const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
const hero = document.querySelector(".hero");
const canvas = hero.querySelector("canvas");
const brush = canvas.getContext("2d");

if (brush) {
  const sparks = [];
  const arc = document.createElement("canvas");
  arc.width = arc.height = 192;
  const glow = arc.getContext("2d");
  const light = glow.createRadialGradient(96, 96, 0, 96, 96, 96);
  light.addColorStop(0, "rgba(255,249,227,.88)");
  light.addColorStop(.09, "rgba(255,196,132,.52)");
  light.addColorStop(.35, "rgba(255,166,94,.16)");
  light.addColorStop(1, "rgba(255,166,94,0)");
  glow.fillStyle = light;
  glow.fillRect(0, 0, 192, 192);

  let width = 0;
  let height = 0;
  let visible = false;
  let frame = 0;
  let previous = 0;
  let elapsed = 0;
  let nextSpark = 0;

  function resize() {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    const density = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * density);
    canvas.height = Math.round(height * density);
    brush.setTransform(density, 0, 0, density, 0, 0);
    if (!frame) paint(0, false);
  }

  function emit() {
    if (sparks.length >= 58) return;
    const angle = 2.2 + Math.random() * .9;
    const speed = 85 + Math.random() * Math.min(width, 530);
    const lifetime = .19 + Math.random() * .53;
    sparks.push({
      x: width * .48,
      y: height * .65,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      time: lifetime,
      lifetime
    });
  }

  function paint(delta, animated) {
    brush.clearRect(0, 0, width, height);
    const x = width * .48;
    const y = height * .65;
    const radius = Math.min(114, width * .24);
    brush.globalAlpha = animated ? .74 + .14 * Math.sin(elapsed * 5) : .8;
    brush.drawImage(arc, x - radius, y - radius, radius * 2, radius * 2);
    brush.globalAlpha = 1;

    if (!animated) return;
    nextSpark -= delta;
    while (nextSpark <= 0) {
      emit();
      nextSpark += .018 + Math.random() * .026;
    }
    brush.strokeStyle = "#ffd3a5";
    brush.lineWidth = 1;
    for (let i = sparks.length - 1; i >= 0; i--) {
      const spark = sparks[i];
      spark.time -= delta;
      if (spark.time <= 0) {
        sparks.splice(i, 1);
        continue;
      }
      spark.vy += 155 * delta;
      spark.x += spark.vx * delta;
      spark.y += spark.vy * delta;
      brush.globalAlpha = .85 * spark.time / spark.lifetime;
      brush.beginPath();
      brush.moveTo(spark.x, spark.y);
      brush.lineTo(spark.x - spark.vx * .024, spark.y - spark.vy * .024);
      brush.stroke();
    }
    brush.globalAlpha = 1;
  }

  function tick(now) {
    const delta = previous ? Math.min((now - previous) / 1000, .035) : 0;
    previous = now;
    elapsed += delta;
    paint(delta, true);
    frame = requestAnimationFrame(tick);
  }

  function syncMotion() {
    const playing = visible && !document.hidden && !reducedMotion.matches;
    hero.classList.toggle("is-playing", playing);
    if (playing && !frame) {
      previous = 0;
      frame = requestAnimationFrame(tick);
    } else if (!playing) {
      cancelAnimationFrame(frame);
      frame = 0;
      sparks.length = 0;
      paint(0, false);
    }
  }

  if (!reducedMotion.matches) hero.classList.add("has-motion");
  new ResizeObserver(resize).observe(canvas);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    syncMotion();
  }).observe(hero);
  reducedMotion.addEventListener("change", syncMotion);
  document.addEventListener("visibilitychange", syncMotion);
}

// The photo stays visible throughout the temper-color sweep.
const shots = [...document.querySelectorAll(".projects img")].map(photo => {
  const shot = document.createElement("div");
  shot.className = "shot";
  photo.before(shot);
  shot.append(photo);
  return shot;
});
const activeShots = new Set();
let wipeFrame = 0;

function updateWipes() {
  wipeFrame = 0;
  const viewport = innerHeight;
  for (const shot of activeShots) {
    const { top } = shot.getBoundingClientRect();
    const progress = Math.min(1, Math.max(0, (viewport - top) / (viewport * .46)));
    shot.style.setProperty("--wipe-width", 1 - progress);
    shot.style.setProperty("--wipe-opacity", Math.sin(progress * Math.PI) * .29);
  }
}

function queueWipes() {
  if (!wipeFrame && activeShots.size && !reducedMotion.matches) {
    wipeFrame = requestAnimationFrame(updateWipes);
  }
}

const shotObserver = new IntersectionObserver(entries => {
  for (const { target, isIntersecting } of entries) {
    if (isIntersecting) activeShots.add(target);
    else {
      activeShots.delete(target);
      target.style.removeProperty("--wipe-width");
      target.style.removeProperty("--wipe-opacity");
    }
  }
  queueWipes();
});
shots.forEach(shot => shotObserver.observe(shot));
addEventListener("scroll", queueWipes, { passive: true });
addEventListener("resize", queueWipes);
reducedMotion.addEventListener("change", queueWipes);

const sound = document.querySelector(".sound");
const status = document.querySelector(".sound-status");
const AudioEngine = window.AudioContext || window.webkitAudioContext;
const preference = "red-rooster-shop-sound";
let audio;
let master;
let noise;
let timer;
let enabled = false;

function rememberSound(value) {
  try {
    localStorage.setItem(preference, value ? "on" : "off");
  } catch {
    // Audio still works in browsers that block storage.
  }
}

function setupAudio() {
  audio = new AudioEngine();
  master = audio.createGain();
  master.gain.value = 0;
  master.connect(audio.destination);

  for (const [frequency, volume] of [[60, .14], [120, .045]]) {
    const motor = audio.createOscillator();
    const level = audio.createGain();
    motor.frequency.value = frequency;
    level.gain.value = volume;
    motor.connect(level).connect(master);
    motor.start();
  }

  noise = audio.createBuffer(1, Math.ceil(audio.sampleRate * .23), audio.sampleRate);
  const samples = noise.getChannelData(0);
  for (let i = 0; i < samples.length; i++) {
    const sputter = Math.sin(i * .014) > .48 ? 1 : .18;
    samples[i] = (Math.random() * 2 - 1) * sputter;
  }
}

function scheduleCrackle() {
  timer = setTimeout(() => {
    if (!enabled || document.hidden) return;
    const arcNoise = audio.createBufferSource();
    const filter = audio.createBiquadFilter();
    const level = audio.createGain();
    const now = audio.currentTime;
    arcNoise.buffer = noise;
    filter.type = "bandpass";
    filter.frequency.value = 2250;
    level.gain.setValueAtTime(0, now);
    level.gain.linearRampToValueAtTime(.17, now + .018);
    level.gain.exponentialRampToValueAtTime(.001, now + .22);
    arcNoise.connect(filter).connect(level).connect(master);
    arcNoise.start();
    scheduleCrackle();
  }, 3200 + Math.random() * 5700);
}

function syncAudio() {
  if (!audio) return;
  clearTimeout(timer);
  const playing = enabled && !document.hidden;
  master.gain.setTargetAtTime(playing ? .28 : 0, audio.currentTime, .045);
  if (playing) scheduleCrackle();
}

if (AudioEngine) {
  sound.hidden = false;
  try {
    if (localStorage.getItem(preference) === "on") status.textContent = "Tap to resume";
  } catch {
    // A fresh visit always starts silent.
  }

  sound.addEventListener("click", async () => {
    status.textContent = "";
    if (enabled) {
      enabled = false;
    } else {
      try {
        if (!audio) setupAudio();
        await audio.resume();
        enabled = true;
      } catch {
        status.textContent = "Sound unavailable";
      }
    }
    sound.setAttribute("aria-pressed", String(enabled));
    rememberSound(enabled);
    syncAudio();
  });
  document.addEventListener("visibilitychange", syncAudio);
}
