# Pomodoro

A small desk timer for one focus session in the browser.

- 25-minute work countdown
- Start, pause, and reset
- 5-minute short break after each completed work interval
- Count of pomodoros finished on this page

Space starts or pauses the timer, and R resets the current interval.

When a work interval reaches zero, the completed count goes up by one and a 5-minute break starts on its own. When the break reaches zero, the timer returns to a paused 25-minute work interval. Press start for the next one.

Reset stops the clock and restores the full length of the interval you are in: 25:00 during work, or 5:00 during a break. It does not clear the completed count. The count lives only in this page. Refreshing starts again at 0.

## Run

Open `index.html` in a desktop browser.

Or, from this folder:

```bash
python3 -m http.server 8080
```

Then visit http://localhost:8080

## Checks

The countdown rules are covered by a Node test (no install):

```bash
node --test timer.test.js
```

## 运行

用桌面浏览器直接打开 `index.html`。

也可以在这个目录执行：

```bash
python3 -m http.server 8080
```

然后访问 http://localhost:8080 。

完成次数只保存在当前页面里，刷新后从 0 重新开始。Reset 会暂停并把当前这一段恢复到完整时长（工作 25:00，休息 5:00），不会清除已完成的番茄数。

空格开始或暂停，R 重置当前这一段。

## Fonts

Fraunces and Sora are included under the SIL Open Font License. See `fonts/Fraunces-OFL.txt` and `fonts/Sora-OFL.txt`.
