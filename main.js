const calm = matchMedia('(prefers-reduced-motion: reduce)');

// Dusty car: paint the dirt, then erase it where the pointer goes.
const dirt = document.getElementById('dirt');
const g = dirt.getContext('2d');
function paintDirt() {
  g.globalCompositeOperation = 'source-over';
  g.clearRect(0, 0, 600, 360);
  g.fillStyle = 'rgba(128,104,72,.88)';
  g.fillRect(0, 0, 600, 360);
  let seed = 7;
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  for (let i = 0; i < 260; i++) {
    g.fillStyle = `rgba(70,52,32,${0.15 + random() * 0.4})`;
    g.beginPath();
    g.arc(random() * 600, random() * 360, 2 + random() * 16, 0, 7);
    g.fill();
  }
  g.fillStyle = '#f2ede1';
  g.textAlign = 'center';
  g.font = "700 54px 'Caveat', cursive";
  g.fillText('wash me!', 300, 70);
}
function wipe(e) {
  if (e.pointerType === 'touch' && !e.buttons) return;
  const box = dirt.getBoundingClientRect();
  g.globalCompositeOperation = 'destination-out';
  g.beginPath();
  g.arc((e.clientX - box.left) * 600 / box.width, (e.clientY - box.top) * 360 / box.height, 38, 0, 7);
  g.fill();
}
paintDirt();
document.fonts.ready.then(paintDirt);
dirt.addEventListener('pointerdown', wipe);
dirt.addEventListener('pointermove', wipe);
document.getElementById('dirty').addEventListener('click', paintDirt);

// Salon booking demo. Nothing is sent anywhere.
const reply = document.getElementById('reply');
const confetti = document.getElementById('confetti');
document.querySelectorAll('.slots button').forEach((button) => {
  button.addEventListener('click', () => {
    reply.querySelectorAll('.time').forEach((el) => { el.textContent = button.textContent; });
    reply.hidden = false;
    confetti.classList.remove('go');
    void confetti.offsetWidth; // restart the burst
    confetti.classList.add('go');
  });
});

// Draggable stickers.
document.querySelectorAll('.sticker').forEach((el) => {
  let x = 0, y = 0, startX = 0, startY = 0, held = false;
  el.addEventListener('pointerdown', (e) => {
    held = true;
    startX = e.clientX - x;
    startY = e.clientY - y;
    el.setPointerCapture(e.pointerId);
    el.style.zIndex = 5;
  });
  el.addEventListener('pointermove', (e) => {
    if (!held) return;
    x = e.clientX - startX;
    y = e.clientY - startY;
    el.style.transform = `translate(${x}px, ${y}px) rotate(var(--r))`;
  });
  el.addEventListener('pointerup', () => { held = false; });
  el.addEventListener('pointercancel', () => { held = false; });
});

// 3D tilt on the screenshots.
document.querySelectorAll('.print').forEach((el) => {
  el.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch' || calm.matches) return;
    const box = el.getBoundingClientRect();
    const x = (e.clientX - box.left) / box.width - 0.5;
    const y = (e.clientY - box.top) / box.height - 0.5;
    el.style.transform = `perspective(700px) rotateX(${-y * 10}deg) rotateY(${x * 12}deg) scale(1.03)`;
  });
  el.addEventListener('pointerleave', () => { el.style.transform = ''; });
});
