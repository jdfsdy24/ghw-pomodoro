(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
  } else {
    root.Pomodoro = factory();
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  var WORK_SECONDS = 25 * 60;
  var BREAK_SECONDS = 5 * 60;

  function createTimer(config) {
    var workMs = config.workSeconds * 1000;
    var breakMs = config.breakSeconds * 1000;
    var state = {
      mode: "work",
      running: false,
      completed: 0,
      durationMs: workMs,
      remainingMs: workMs,
      endAt: null,
    };

    function phaseMs(mode) {
      return mode === "work" ? workMs : breakMs;
    }

    function catchUp(now) {
      if (!state.running || state.endAt == null) {
        return;
      }

      while (state.running && state.endAt != null && now >= state.endAt) {
        var endedAt = state.endAt;
        if (state.mode === "work") {
          state.completed += 1;
          state.mode = "break";
          state.durationMs = breakMs;
          state.remainingMs = breakMs;
          state.running = true;
          state.endAt = endedAt + breakMs;
        } else {
          state.mode = "work";
          state.durationMs = workMs;
          state.remainingMs = workMs;
          state.running = false;
          state.endAt = null;
        }
      }

      if (state.running && state.endAt != null && now < state.endAt) {
        state.remainingMs = state.endAt - now;
      }
    }

    function snapshot() {
      return {
        mode: state.mode,
        running: state.running,
        completed: state.completed,
        remainingMs: state.remainingMs,
        durationMs: state.durationMs,
        remaining: Math.max(0, Math.ceil(state.remainingMs / 1000)),
        duration: Math.round(state.durationMs / 1000),
      };
    }

    return {
      snapshot: snapshot,
      start: function (now) {
        catchUp(now);
        if (state.running) {
          return snapshot();
        }
        if (state.remainingMs <= 0) {
          state.remainingMs = phaseMs(state.mode);
          state.durationMs = state.remainingMs;
        }
        state.running = true;
        state.endAt = now + state.remainingMs;
        return snapshot();
      },
      pause: function (now) {
        if (!state.running) {
          return snapshot();
        }
        catchUp(now);
        if (!state.running || state.endAt == null) {
          return snapshot();
        }
        state.remainingMs = Math.max(0, state.endAt - now);
        state.running = false;
        state.endAt = null;
        return snapshot();
      },
      // Restore the full length of the current interval and pause.
      // The completed count stays, because reset is a clock control.
      reset: function () {
        state.running = false;
        state.endAt = null;
        state.durationMs = phaseMs(state.mode);
        state.remainingMs = state.durationMs;
        return snapshot();
      },
      tick: function (now) {
        catchUp(now);
        return snapshot();
      },
    };
  }

  return {
    WORK_SECONDS: WORK_SECONDS,
    BREAK_SECONDS: BREAK_SECONDS,
    createTimer: createTimer,
  };
});
