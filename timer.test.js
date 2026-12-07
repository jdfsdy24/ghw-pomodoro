const test = require("node:test");
const assert = require("node:assert/strict");
const { createTimer, WORK_SECONDS, BREAK_SECONDS } = require("./timer.js");

const WORK = WORK_SECONDS;
const BREAK = BREAK_SECONDS;

function make(workSeconds = WORK, breakSeconds = BREAK) {
  return createTimer({ workSeconds, breakSeconds });
}

test("opens on a 25-minute work timer with nothing completed", () => {
  const snap = make().snapshot();
  assert.equal(snap.mode, "work");
  assert.equal(snap.remaining, 25 * 60);
  assert.equal(snap.duration, 25 * 60);
  assert.equal(snap.running, false);
  assert.equal(snap.completed, 0);
});

test("counts down from the start timestamp", () => {
  const timer = make();
  const start = 1_000;
  timer.start(start);
  assert.equal(timer.tick(start + 999).remaining, WORK);
  assert.equal(timer.tick(start + 1000).remaining, WORK - 1);
  assert.equal(timer.tick(start + 90_000).remaining, WORK - 90);
});

test("pause holds the remaining time", () => {
  const timer = make();
  const start = 5_000;
  timer.start(start);
  const paused = timer.pause(start + 90_000);
  assert.equal(paused.running, false);
  assert.equal(paused.remaining, WORK - 90);
  assert.equal(paused.completed, 0);
  assert.equal(timer.tick(start + 400_000).remaining, WORK - 90);
  assert.equal(timer.tick(start + 400_000).running, false);
});

test("resume continues from the paused instant", () => {
  const timer = make();
  timer.start(0);
  timer.pause(1_500);
  timer.start(10_000);
  const snap = timer.tick(10_500);
  assert.equal(snap.running, true);
  assert.equal(snap.remaining, WORK - 2);
});

test("a second start while running does not move the end time", () => {
  const timer = make();
  timer.start(0);
  timer.start(5_000);
  assert.equal(timer.tick(10_000).remaining, WORK - 10);
});

test("reset restores the current work interval and does not change the count", () => {
  const timer = make();
  timer.start(0);
  timer.tick(10_000);
  const snap = timer.reset();
  assert.equal(snap.mode, "work");
  assert.equal(snap.running, false);
  assert.equal(snap.remaining, WORK);
  assert.equal(snap.completed, 0);
});

test("finishing a work interval increments the count and starts a 5-minute break", () => {
  const timer = make();
  const start = 8_000;
  timer.start(start);
  const done = timer.tick(start + WORK * 1000);
  assert.equal(done.completed, 1);
  assert.equal(done.mode, "break");
  assert.equal(done.running, true);
  assert.equal(done.remaining, BREAK);
  assert.equal(done.duration, BREAK);
});

test("the break keeps counting down", () => {
  const timer = make();
  timer.start(0);
  const midBreak = timer.tick(WORK * 1000 + 30_000);
  assert.equal(midBreak.mode, "break");
  assert.equal(midBreak.running, true);
  assert.equal(midBreak.remaining, BREAK - 30);
  assert.equal(midBreak.completed, 1);
});

test("finishing the break returns to a paused 25-minute work timer", () => {
  const timer = make();
  timer.start(0);
  const after = timer.tick((WORK + BREAK) * 1000);
  assert.equal(after.mode, "work");
  assert.equal(after.running, false);
  assert.equal(after.remaining, WORK);
  assert.equal(after.completed, 1);
});

test("time past the break does not start another pomodoro on its own", () => {
  const timer = make();
  timer.start(0);
  const after = timer.tick((WORK + BREAK + WORK) * 1000);
  assert.equal(after.completed, 1);
  assert.equal(after.mode, "work");
  assert.equal(after.running, false);
});

test("a second finished work interval increments the count again", () => {
  const timer = make();
  timer.start(0);
  timer.tick((WORK + BREAK) * 1000);
  timer.start((WORK + BREAK) * 1000);
  const second = timer.tick((WORK + BREAK + WORK) * 1000);
  assert.equal(second.completed, 2);
  assert.equal(second.mode, "break");
  assert.equal(second.running, true);
  assert.equal(second.remaining, BREAK);
});

test("reset during a break restores 5:00 and keeps the completed count", () => {
  const timer = make();
  timer.start(0);
  timer.tick(WORK * 1000 + 20_000);
  const snap = timer.reset();
  assert.equal(snap.mode, "break");
  assert.equal(snap.running, false);
  assert.equal(snap.remaining, BREAK);
  assert.equal(snap.completed, 1);
});

test("pausing exactly as work ends still counts the pomodoro", () => {
  const timer = make();
  timer.start(0);
  const snap = timer.pause(WORK * 1000);
  assert.equal(snap.completed, 1);
  assert.equal(snap.mode, "break");
  assert.equal(snap.running, false);
  assert.equal(snap.remaining, BREAK);
});

test("repeated ticks after the boundary do not double-count", () => {
  const timer = make();
  timer.start(0);
  timer.tick(WORK * 1000);
  const again = timer.tick(WORK * 1000 + 1000);
  assert.equal(again.completed, 1);
  assert.equal(again.mode, "break");
  assert.equal(again.remaining, BREAK - 1);
});

test("short durations still switch phases", () => {
  const timer = make(3, 2);
  timer.start(0);
  assert.equal(timer.tick(3000).mode, "break");
  assert.equal(timer.tick(3000).completed, 1);
  const done = timer.tick(5000);
  assert.equal(done.mode, "work");
  assert.equal(done.running, false);
  assert.equal(done.remaining, 3);
  assert.equal(done.completed, 1);
});
