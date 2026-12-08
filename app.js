(function () {
  var RADIUS = 86;
  var CIRCUMFERENCE = 2 * Math.PI * RADIUS;
  var timer = Pomodoro.createTimer({
    workSeconds: Pomodoro.WORK_SECONDS,
    breakSeconds: Pomodoro.BREAK_SECONDS,
  });

  var timeEl = document.getElementById("time");
  var modeEl = document.getElementById("mode-label");
  var statusEl = document.getElementById("status");
  var countEl = document.getElementById("count");
  var countNoteEl = document.getElementById("count-note");
  var startBtn = document.getElementById("start");
  var pauseBtn = document.getElementById("pause");
  var resetBtn = document.getElementById("reset");
  var ring = document.getElementById("ring");

  var previous = timer.snapshot();
  var banner = "";
  var intervalId = null;

  ring.style.strokeDasharray = String(CIRCUMFERENCE);
  ring.style.strokeDashoffset = "0";

  function format(seconds) {
    var minutes = Math.floor(seconds / 60);
    var secs = seconds % 60;
    return String(minutes).padStart(2, "0") + ":" + String(secs).padStart(2, "0");
  }

  function timeLabel(seconds) {
    var minutes = Math.floor(seconds / 60);
    var secs = seconds % 60;
    var minuteUnit = minutes === 1 ? "minute" : "minutes";
    var secondUnit = secs === 1 ? "second" : "seconds";
    return minutes + " " + minuteUnit + " " + secs + " " + secondUnit + " remaining";
  }

  function steadyStatus(current) {
    var partial = current.remainingMs < current.durationMs;
    if (current.mode === "work") {
      if (current.running) {
        return "Work in progress.";
      }
      if (partial) {
        return "Paused.";
      }
      return "Ready. Press start for 25 minutes of work.";
    }
    if (current.running) {
      return "Short break.";
    }
    if (partial) {
      return "Break paused.";
    }
    return "Short break is ready. Press start for 5 minutes.";
  }

  function setText(el, value) {
    if (el.textContent !== value) {
      el.textContent = value;
    }
  }

  function setRing(current) {
    var progress = current.durationMs === 0 ? 0 : current.remainingMs / current.durationMs;
    var offset = CIRCUMFERENCE * (1 - progress);
    var prior = Number(ring.dataset.offset || "0");
    if (Math.abs(offset - prior) > CIRCUMFERENCE * 0.5) {
      ring.style.transition = "none";
      ring.style.strokeDashoffset = String(offset);
      ring.getBoundingClientRect();
      ring.style.transition = "";
    } else {
      ring.style.strokeDashoffset = String(offset);
    }
    ring.dataset.offset = String(offset);
  }

  function render() {
    var current = timer.snapshot();
    if (current.completed > previous.completed) {
      banner = "Pomodoro complete. Short break started.";
    } else if (previous.mode === "break" && current.mode === "work") {
      banner = "Break complete. Press start for the next 25 minutes.";
    }
    previous = current;

    var modeLabel = current.mode === "work" ? "Work" : "Short break";
    var countWord = current.completed === 1 ? "pomodoro" : "pomodoros";
    var status = banner || steadyStatus(current);
    var partial = !current.running && current.remainingMs < current.durationMs;
    var title = current.running || partial || current.completed > 0
      ? format(current.remaining) + " · " + modeLabel + " — Pomodoro"
      : "Pomodoro";

    setText(timeEl, format(current.remaining));
    timeEl.setAttribute("aria-label", timeLabel(current.remaining));
    setText(modeEl, modeLabel);
    setText(countEl, String(current.completed));
    setText(countNoteEl, countWord);
    setText(statusEl, status);
    setText(startBtn, partial ? "Resume" : "Start");
    document.body.dataset.mode = current.mode;
    startBtn.parentElement.dataset.running = current.running ? "true" : "false";
    ring.style.strokeLinecap = current.remainingMs >= current.durationMs - 50 ? "butt" : "round";
    document.title = title;
    startBtn.disabled = current.running;
    pauseBtn.disabled = !current.running;
    setRing(current);
  }

  function stopLoop() {
    if (intervalId != null) {
      clearInterval(intervalId);
      intervalId = null;
    }
  }

  function startLoop() {
    if (intervalId != null) {
      return;
    }
    intervalId = setInterval(function () {
      var snap = timer.tick(Date.now());
      render();
      if (!snap.running) {
        stopLoop();
      }
    }, 200);
  }

  startBtn.addEventListener("click", function () {
    banner = "";
    timer.start(Date.now());
    render();
    startLoop();
  });

  pauseBtn.addEventListener("click", function () {
    banner = "";
    timer.pause(Date.now());
    render();
    stopLoop();
  });

  resetBtn.addEventListener("click", function () {
    banner = "";
    timer.reset();
    render();
    stopLoop();
  });

  function isTypingTarget(target) {
    if (!target || !target.tagName) {
      return false;
    }
    var tag = target.tagName;
    return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || target.isContentEditable;
  }

  function toggleFromKeyboard() {
    banner = "";
    if (timer.snapshot().running) {
      timer.pause(Date.now());
      stopLoop();
    } else {
      timer.start(Date.now());
      startLoop();
    }
    render();
  }

  document.addEventListener("keydown", function (event) {
    if (event.defaultPrevented || event.repeat || event.isComposing) {
      return;
    }
    if (event.ctrlKey || event.metaKey || event.altKey) {
      return;
    }
    if (isTypingTarget(event.target)) {
      return;
    }

    var key = event.key;
    if (key === " " || key === "Spacebar" || event.code === "Space") {
      var focused = event.target;
      if (focused && focused.tagName === "BUTTON") {
        if (focused.id === "reset" || !focused.disabled) {
          return;
        }
      }
      event.preventDefault();
      toggleFromKeyboard();
      return;
    }

    if (key === "r" || key === "R") {
      banner = "";
      timer.reset();
      render();
      stopLoop();
    }
  });

  document.addEventListener("visibilitychange", function () {
    if (document.visibilityState === "visible") {
      var snap = timer.tick(Date.now());
      render();
      if (snap.running) {
        startLoop();
      } else {
        stopLoop();
      }
    }
  });

  render();
})();
