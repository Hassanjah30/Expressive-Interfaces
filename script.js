let viewport = document.getElementById('viewport');
let world = document.getElementById('world');
let panels = document.getElementsByClassName('panel');

let W = window.innerWidth;
let pos = 0;
let target = 0;
let lastPos = 0;
let speed = 0;
let frame = 0;

let done = [true, false, false, false, true, true];

let secondsDriving = 0;
let arrived = false;

let road = document.getElementById('road');
let rctx = road.getContext('2d');

let days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

let homeMin = 0;
let homeSec = 0;
let homeDay = 0;
let timeLoaded = false;

let homeOffset = -18000;
let awayOffset = 18000;
let awayTemp = 0;
let awayCode = 0;
let weatherLoaded = false;

function setClock(localSeconds) {
  let totalMin = Math.floor(localSeconds / 60);
  let dayCount = Math.floor(totalMin / 1440);
  homeMin = totalMin - dayCount * 1440;
  homeSec = localSeconds - totalMin * 60;
  homeDay = dayCount + 4 - Math.floor((dayCount + 4) / 7) * 7;
  timeLoaded = true;
  updateText();
}

function loadTime() {
  let url = `https://worldtimeapi.org/api/timezone/America/Toronto`;

  fetch(url)
    .then(response => response.json())
    .then(data => {
      setClock(data.unixtime + data.raw_offset + data.dst_offset);
    })
    .catch(error => {
      console.error('Error:', error);
    });
}

function loadWeather(lat, lon, isHome) {
  let url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,weather_code&timezone=auto&timeformat=unixtime`;

  fetch(url)
    .then(response => response.json())
    .then(data => {
      if (data.error === true) {
        console.error('Error:', data.reason);
        return;
      }
      if (isHome) {
        homeOffset = data.utc_offset_seconds;
        if (timeLoaded === false) {
          setClock(data.current.time + data.utc_offset_seconds);
        }
      } else {
        awayOffset = data.utc_offset_seconds;
        awayTemp = data.current.temperature_2m;
        awayCode = data.current.weather_code;
        weatherLoaded = true;
      }
      updateText();
    })
    .catch(error => {
      console.error('Error:', error);
    });
}

function hoursAhead() {
  return (awayOffset - homeOffset) / 3600;
}

function awayMinutes() {
  let total = homeMin + hoursAhead() * 60;
  if (total >= 1440) {
    total = total - 1440;
  }
  return total;
}

function awayDay() {
  let total = homeMin + hoursAhead() * 60;
  if (total >= 1440) {
    if (homeDay === 6) {
      return 0;
    }
    return homeDay + 1;
  }
  return homeDay;
}

function formatMinutes(total) {
  total = Math.floor(total);
  if (total >= 1440) {
    total = total - 1440;
  }
  let h = Math.floor(total / 60);
  let m = total - h * 60;
  let ampm = 'am';
  if (h >= 12) {
    ampm = 'pm';
  }
  let h12 = h;
  if (h12 > 12) {
    h12 = h12 - 12;
  }
  if (h12 === 0) {
    h12 = 12;
  }
  if (m < 10) {
    m = '0' + m;
  }
  return h12 + ':' + m + ' ' + ampm;
}

function weatherWords(code) {
  if (code === 0) return 'clear';
  if (code <= 2) return 'a few clouds';
  if (code === 3) return 'overcast';
  if (code === 45 || code === 48) return 'fog';
  if (code >= 51 && code <= 67) return 'rain';
  if (code >= 71 && code <= 77) return 'snow';
  if (code >= 80 && code <= 82) return 'showers';
  return 'storms';
}

function updateText() {
  if (timeLoaded === false) {
    return;
  }

  document.getElementById('t-home').textContent = formatMinutes(homeMin);
  document.getElementById('t-away').textContent = formatMinutes(awayMinutes());
  document.getElementById('arr-time').textContent = formatMinutes(awayMinutes());

  if (weatherLoaded) {
    document.getElementById('arr-wx').textContent =
      'Lahore right now: ' + Math.floor(awayTemp + 0.5) + '°, ' + weatherWords(awayCode) + '.';
  } else {
    document.getElementById('arr-wx').textContent = 'Lahore right now: no weather signal, but the time is right.';
  }

  if (homeDay != awayDay()) {
    document.getElementById('tomorrow-line').textContent = "It's already " + days[awayDay()] + ' there.';
    document.getElementById('tomorrow-sub').textContent =
      days[homeDay] + ' night here, ' + days[awayDay()] + ' morning there. You lose a day every time you call.';
  } else {
    document.getElementById('tomorrow-line').textContent = 'Same day there. Different everything else.';
    document.getElementById('tomorrow-sub').textContent =
      "It's " + days[homeDay] + ' in both cities, but she is ' + hoursAhead() + ' hours further into it.';
  }
}

function tick() {
  secondsDriving++;
  if (timeLoaded === false) {
    return;
  }
  homeSec++;
  if (homeSec >= 60) {
    homeSec = 0;
    homeMin++;
    if (homeMin >= 1440) {
      homeMin = 0;
      homeDay++;
      if (homeDay === 7) {
        homeDay = 0;
      }
    }
  }
  updateText();
}

loadTime();
loadWeather(43.59, -79.64, true);
loadWeather(31.55, 74.34, false);
setInterval(tick, 1000);

let bells = document.getElementsByClassName('bell');

function buildWorld() {
  W = window.innerWidth;
  world.style.width = (6 * W) + 'px';
  for (let i = 0; i < panels.length; i++) {
    panels[i].style.left = (i * W) + 'px';
    panels[i].style.width = W + 'px';
  }

  let html = '';
  for (let x = 10; x < 6 * W; x = x + 34) {
    html += '<span class="bell" style="left:' + x + 'px"></span>';
  }
  document.getElementById('fringe').innerHTML = html;

  road.width = window.innerWidth;
  road.height = 56;
}

buildWorld();
window.addEventListener('resize', function () {
  let progress = pos / (5 * W);
  buildWorld();
  pos = progress * 5 * W;
  target = pos;
});

function maxAllowed() {
  for (let i = 0; i < done.length; i++) {
    if (done[i] === false) {
      return i * W;
    }
  }
  return 5 * W;
}

function moveTo(x) {
  target = x;
  if (target < 0) {
    target = 0;
  }
  if (target > maxAllowed()) {
    target = maxAllowed();
    if (maxAllowed() < 5 * W) {
      bump();
    }
  }
}

let nudgeTimer;
let bumping = false;

function bump() {
  if (bumping) {
    return;
  }
  bumping = true;
  let gate = document.getElementById('gate-' + Math.floor(maxAllowed() / W + 0.5));
  gate.className = 'gate shake';
  let nudge = document.getElementById('nudge');
  nudge.textContent = 'road closed. finish this stop first.';
  nudge.className = 'show';

  clearTimeout(nudgeTimer);
  nudgeTimer = setTimeout(function () {
    gate.className = 'gate';
    nudge.className = '';
    bumping = false;
  }, 900);
}

let dragging = false;
let dragStartX = 0;
let dragStartTarget = 0;
let pressedControl = false;

viewport.addEventListener('mousedown', function (e) {
  if (pressedControl) {
    pressedControl = false;
    return;
  }
  dragging = true;
  dragStartX = e.clientX;
  dragStartTarget = target;
  viewport.className = 'dragging';
});

document.addEventListener('mousemove', function (e) {
  if (dragging === true) {
    moveTo(dragStartTarget - (e.clientX - dragStartX) * 1.3);
  }
});

document.addEventListener('mouseup', function (e) {
  if (dragging === true) {
    let moved = e.clientX - dragStartX;
    if (moved < 6 && moved > -6) {
      if (e.clientX > window.innerWidth / 2) {
        moveTo((currentStop() + 1) * W);
      } else {
        moveTo((currentStop() - 1) * W);
      }
    }
  }
  dragging = false;
  viewport.className = '';
  stopHold();
});

function currentStop() {
  return Math.floor(pos / W + 0.5);
}

let hold = document.getElementById('hold');
let callLine = document.getElementById('call-line');
let mirrorBox = document.getElementById('mirrors');
let holding = false;
let signal = 0;
let lastStage = -1;

let callLines = [
  'dialling +92 42...',
  'ringing...',
  'ringing... come on...',
  'ammi? can you hear me?',
  'connected.'
];

let mirrorCount = 20;
let mirrorHtml = '';
for (let i = 0; i < mirrorCount; i++) {
  let angle = (i / mirrorCount) * Math.PI * 2 - Math.PI / 2;
  let x = 50 + Math.sin(angle + Math.PI / 2) * 46;
  let y = 50 + Math.sin(angle) * 46;
  mirrorHtml += '<span class="mirror" style="left:' + x + '%; top:' + y + '%"></span>';
}
mirrorBox.innerHTML = mirrorHtml;
let mirrors = document.getElementsByClassName('mirror');

function startHold() {
  pressedControl = true;
  if (done[1] === true || currentStop() != 1) {
    return;
  }
  holding = true;
  signal = signal + 0.08;
  hold.className = 'pressed';
}

function stopHold() {
  if (holding === false) {
    return;
  }
  holding = false;
  hold.className = '';
  lastStage = -1;
  if (done[1] === false && signal > 0.03) {
    callLine.textContent = 'the line is dropping. hold on longer.';
  }
}

hold.addEventListener('mousedown', startHold);

function updateCall() {
  if (done[1] === true) {
    return;
  }
  if (holding === true) {
    signal = signal + 0.0045;
  } else {
    signal = signal - 0.004;
  }
  if (signal < 0) {
    signal = 0;
  }

  let lit = Math.floor(signal * mirrorCount);
  for (let i = 0; i < mirrorCount; i++) {
    if (i < lit) {
      mirrors[i].className = 'mirror lit';
    } else {
      mirrors[i].className = 'mirror';
    }
  }

  let stage = Math.min(4, Math.floor(signal * 5));
  if (holding === true && stage != lastStage) {
    callLine.textContent = callLines[stage];
    lastStage = stage;
  }

  if (signal >= 1) {
    holding = false;
    done[1] = true;
    hold.className = '';
    for (let i = 0; i < mirrorCount; i++) {
      mirrors[i].className = 'mirror lit';
    }
    hold.innerHTML = '<span class="ur">ہیلو</span><span class="hold-en">hello?</span>';
    callLine.textContent = 'connected. she picked up. keep driving →';
    document.getElementById('gate-1').className = 'gate open';
  }
}

let slider = document.getElementById('slider');
let ovMsg = document.getElementById('ov-msg');
let faceHome = document.getElementById('face-home').getContext('2d');
let faceAway = document.getElementById('face-away').getContext('2d');

let overlapHours = [8, 10, 13];
let overlapTexts = [
  "8 am here. She's making dinner and asking if I ate.",
  'You get good at time zone maths without trying.',
  'Last call before she sleeps. "Jaldi so jana."'
];
let found = [];

function isAwake(h) {
  return h >= 8;
}

function drawClock(ctx, hour, awake) {
  let r = 100;
  ctx.clearRect(0, 0, 220, 220);
  ctx.save();
  ctx.translate(110, 110);

  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  if (awake) {
    ctx.fillStyle = '#ffd400';
  } else {
    ctx.fillStyle = '#0047bb';
  }
  ctx.fill();
  ctx.lineWidth = 6;
  ctx.strokeStyle = '#1b1b1b';
  ctx.stroke();

  for (let i = 0; i < 12; i++) {
    ctx.save();
    ctx.rotate((i / 12) * Math.PI * 2);
    ctx.beginPath();
    ctx.arc(0, -r + 16, 6, 0, Math.PI * 2);
    ctx.fillStyle = '#e4007c';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  }

  let h = hour;
  if (h >= 12) {
    h = h - 12;
  }
  ctx.save();
  ctx.rotate((h / 12) * Math.PI * 2);
  ctx.fillStyle = '#1b1b1b';
  ctx.fillRect(-5, -58, 10, 64);
  ctx.restore();

  ctx.fillStyle = '#1b1b1b';
  ctx.fillRect(-3, -78, 6, 84);

  ctx.beginPath();
  ctx.arc(0, 0, 9, 0, Math.PI * 2);
  ctx.fillStyle = '#e4007c';
  ctx.fill();
  ctx.stroke();

  ctx.restore();
}

function shortHour(h) {
  let h12 = h;
  if (h12 > 12) {
    h12 = h12 - 12;
  }
  if (h12 === 0) {
    h12 = 12;
  }
  if (h < 12) {
    return h12 + ' am';
  }
  return h12 + ' pm';
}

function setState(id, awake, h) {
  let el = document.getElementById(id);
  if (awake) {
    el.textContent = shortHour(h) + ', awake';
    el.className = 'awake';
  } else {
    el.textContent = shortHour(h) + ', asleep';
    el.className = '';
  }
}

function updateOverlap() {
  let h = parseInt(slider.value);
  let a = h + hoursAhead();
  if (a >= 24) {
    a = a - 24;
  }

  drawClock(faceHome, h, isAwake(h));
  drawClock(faceAway, a, isAwake(a));
  setState('state-home', isAwake(h), h);
  setState('state-away', isAwake(a), a);

  let msg = 'One of us is asleep.';
  if (isAwake(h) && isAwake(a)) {
    msg = "We're both up. Keep looking for something to say.";
    for (let i = 0; i < overlapHours.length; i++) {
      if (overlapHours[i] === h) {
        msg = overlapTexts[i];
        let already = false;
        for (let j = 0; j < found.length; j++) {
          if (found[j] === h) {
            already = true;
          }
        }
        if (already === false) {
          found.push(h);
        }
      }
    }
  }

  if (ovMsg.textContent != msg) {
    ovMsg.textContent = msg;
    ovMsg.className = 'banner';
    setTimeout(function () { ovMsg.className = 'banner show'; }, 20);
  }

  document.getElementById('ov-count').textContent =
    found.length + ' of 3 conversations found. Lahore is ' + hoursAhead() + ' hours ahead right now.';

  if (found.length === 3 && done[2] === false) {
    done[2] = true;
    document.getElementById('gate-2').className = 'gate open';
    document.getElementById('ov-count').textContent = 'All three. Keep driving →';
  }
}

slider.addEventListener('mousedown', function () {
  pressedControl = true;
});
let lastSliderValue = slider.value;

function checkSlider() {
  if (slider.value != lastSliderValue) {
    lastSliderValue = slider.value;
    updateOverlap();
  }
}

updateOverlap();

let plates = document.getElementsByClassName('plate');
let urdu = ['گھر', 'امی', 'بارش', 'چائے', 'دوست', 'واپسی'];
let flipped = [false, false, false, false, false, false];
let timers = [];
let waiting = [false, false, false, false, false, false];

document.addEventListener('mousemove', function (e) {
  for (let i = 0; i < plates.length; i++) {
    if (e.target === plates[i]) {
      if (waiting[i] === false) {
        waiting[i] = true;
        timers[i] = setTimeout(function () { flipPlate(i); }, 800);
      }
    } else if (waiting[i] === true) {
      waiting[i] = false;
      clearTimeout(timers[i]);
    }
  }
});

for (let i = 0; i < plates.length; i++) {
  plates[i].addEventListener('mousedown', function () {
    pressedControl = true;
  });
  plates[i].addEventListener('click', function () {
    if (window.innerWidth < 700) {
      flipPlate(i);
    }
  });
}

function flipPlate(i) {
  if (flipped[i] === true) {
    return;
  }
  flipped[i] = true;
  plates[i].textContent = urdu[i];
  plates[i].className = 'plate urdu';

  let count = 0;
  for (let j = 0; j < flipped.length; j++) {
    if (flipped[j] === true) {
      count++;
    }
  }
  if (count === 6) {
    done[3] = true;
    document.getElementById('gate-3').className = 'gate open';
  }
}

function checkArrival() {
  if (arrived === false && pos > 4.9 * W) {
    arrived = true;
    document.getElementById('arr-line').textContent =
      'You crossed ' + hoursAhead() + ' hours in ' + secondsDriving + ' seconds. The real trip takes most of a day.';
  }
}

document.getElementById('btn-back').addEventListener('mousedown', function () {
  pressedControl = true;
});
document.getElementById('btn-back').addEventListener('click', function () {
  moveTo(0);
});

function drawRoad(progress) {
  let w = road.width;
  rctx.clearRect(0, 0, w, 56);

  rctx.fillStyle = '#2b2b2b';
  rctx.fillRect(0, 0, w, 56);

  rctx.fillStyle = '#ffd400';
  for (let x = 0; x < w; x = x + 40) {
    rctx.fillRect(x, 27, 22, 3);
  }

  let shake = speed * 0.1;
  if (shake < 0) {
    shake = -shake;
  }
  let x = 60 + (w - 170) * progress;
  let y = 14 + Math.sin(frame * 0.3) * Math.min(2, shake);

  rctx.fillStyle = '#e4007c';
  rctx.fillRect(x, y, 60, 26);
  rctx.fillStyle = '#ffd400';
  rctx.fillRect(x, y + 10, 60, 5);
  rctx.fillStyle = '#00a86b';
  rctx.fillRect(x + 60, y + 8, 22, 18);
  rctx.fillStyle = '#fff6dc';
  rctx.fillRect(x + 68, y + 11, 10, 7);

  rctx.fillStyle = '#111';
  rctx.beginPath();
  rctx.arc(x + 14, y + 28, 6, 0, Math.PI * 2);
  rctx.arc(x + 70, y + 28, 6, 0, Math.PI * 2);
  rctx.fill();
}

function animate() {
  frame++;
  pos = pos + (target - pos) * 0.055;
  speed = pos - lastPos;
  lastPos = pos;
  world.style.transform = 'translateX(' + (-pos) + 'px)';

  let swing = Math.max(-40, Math.min(40, speed * 1.2));
  let wobble = Math.sin(frame * 0.07) * 3;
  for (let i = 0; i < bells.length; i++) {
    let side = i - Math.floor(i / 3) * 3 - 1;
    bells[i].style.transform = 'rotate(' + (swing + wobble * side) + 'deg)';
  }

  let progress = Math.max(0, Math.min(1, pos / (5 * W)));
  if (timeLoaded) {
    document.getElementById('hud-time').textContent = formatMinutes(homeMin + progress * hoursAhead() * 60);
  }
  document.getElementById('hud-left').textContent = Math.floor((1 - progress) * hoursAhead() * 10) / 10 + ' hrs';

  updateCall();
  checkSlider();
  checkArrival();
  drawRoad(progress);

  requestAnimationFrame(animate);
}
animate();
