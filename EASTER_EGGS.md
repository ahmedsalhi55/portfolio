# 🥚 Easter eggs — full spoilers

> Want to find them yourself? Close this file and go poke at the board. The 🏆 counter in the top bar tells you how many you've found.

---

## 🖥️ The boot screen

- It's a fake **BIOS POST**: my projects are "detected" as drives, my skills load as "modules", and the trophy cabinet shows the SmartSDG medal.
- <kbd>Enter</kbd> boots **with sound** (you'll hear the classic POST beep), <kbd>S</kbd> boots **silently**.
- **"In a hurry? Plain résumé →"** skips the 3D entirely, for recruiters on a deadline.
- Coffee level is 87%. Imposter syndrome is suppressed.

## 🧠 Overclock the CPU

Go to **About**, then click the **CPU fan** repeatedly.

- The clock goes from 3.60 GHz up to 6.00 GHz, the temperature climbs, the RPM spins up and the fan ring shifts from cyan to orange to red.
- The data packets on the traces speed up with the clock.
- Max it out and you get a **THERMAL THROTTLE** warning, a flickering fan ring, and the **Overclocker** achievement.
- With sound on, the fan noise follows the RPM.

## 🔋 Pull the CMOS battery

The silver coin cell (**BAT1 · CR2032**) near the BIOS chip says "Do not remove!". Click it anyway.

- It pops out and falls off the board, and the whole site **reboots**.
- The POST screen comes back with `CMOS checksum error — Defaults loaded (someone pulled the battery. bold move.)`
- Achievement: **Hard Reset**.

## 🦆 The rubber duck

There's a yellow duck near the debug header: rubber-duck debugging, literally. Click it and it squeaks out advice:

- *"Have you tried explaining it line by line?"*
- *"It's always DNS."*
- *"Off-by-one? Off-by-one."*
- …and a few more.

Talk to it 3 times: **Rubber Duck Debugging** achievement.

## 💻 The terminal

Press <kbd>`</kbd> (or click `>_` in the top bar). <kbd>Tab</kbd> completes, <kbd>↑</kbd>/<kbd>↓</kbd> walk the history, <kbd>Ctrl</kbd>+<kbd>L</kbd> clears, <kbd>Esc</kbd> closes.

| Command | What it does |
| --- | --- |
| `help` | The official command list |
| `whoami` | Who built this |
| `ls`, `cat about.txt` / `skills.json` / `contact.md` / `README.md` | Look around |
| `cd about` / `projects` / `skills` / `journey` / `debug` / `contact` / `home` | Flies the camera to that section |
| `projects`, `open agrismart` | List projects / pull a card out of its slot |
| `neofetch` | System info: OS "AHMEDOS", uptime, live CPU clock, skills as "packages" |
| `git log` | My journey as commits |
| `play stack`, `play bugs` | Start a mini-game |
| `theme night` / `theme day`, `sound on` / `sound off` | Settings |
| `ping` | Pings me from the antenna |
| `resume`, `achievements`, `history`, `date`, `echo`, `clear`, `reboot`, `exit` | The usual |

**Hidden commands** (not in `help`):

| Command | What happens |
| --- | --- |
| `sudo hire ahmed` | `[sudo] password for recruiter: ********` → *Access granted* → flies to Contact. Achievement: **Sudoer** |
| `sudo <anything else>` | "guest is not in the sudoers file. This incident will be reported." |
| `graveyard` (or `ls ~/graveyard`) | ASCII tombstones for my side projects: *R.I.P., never deployed, "it worked on my machine"*, each with a link to resurrect it. Achievement: **Necromancer** |
| `rm -rf /` | Refuses to delete the portfolio, and the board shakes |
| `vim` | "You are now trapped in vim." (It's `:q!`, and that works here too.) |
| `coffee` | Brews an ASCII coffee. +1 productivity |
| `git blame` | Every line: Ahmed. Every bug: also Ahmed. Every fix: definitely Ahmed |
| `git status` | "Your branch is ahead of 'origin/career' by 3 projects" |

## 🎮 Konami code

Anywhere on the page, type <kbd>↑</kbd> <kbd>↑</kbd> <kbd>↓</kbd> <kbd>↓</kbd> <kbd>←</kbd> <kbd>→</kbd> <kbd>←</kbd> <kbd>→</kbd> <kbd>B</kbd> <kbd>A</kbd>.

You get **+30 lives** (a nod to *Contra*), the lights flip, the board shakes, and you earn the **↑↑↓↓←→←→BA** achievement.

## 🌙 Night mode

Press <kbd>N</kbd> or click the moon. The lights go down, the copper traces glow orange, the packets glow cyan, and the CPU gives off heat. Achievement: **Lights Out**.

## 🧱 Stack Overflow (Skills)

- Every block carries one of my skills.
- Click, tap or press <kbd>Space</kbd> to drop. Overhang is sliced off and falls away.
- Land within a hair of perfect and you get a **PERFECT** shockwave and a higher pitch. Three perfects in a row and the block **grows back**.
- Miss completely and you get `Exception in thread "main" StackOverflowError at ahmed.skills.stack(depth=N)`.
- Reach depth **10**: **Stack Overflow** achievement. Your best score is saved.

## 🐛 Bug Hunt (Debug)

- *INCIDENT #418 · SEV-2: Bugs detected in production.*
- Bugs crawl in from the edges and **climb over components** on their way to the CPU. Every bug that gets in adds 12% CPU load and shakes the board.
- Survive 30 seconds and you get `git commit -m "fix: squash N bugs"`.
- Hit 100% load and you get a blue-screen **Kernel panic — not syncing: too many bugs in production**.
- Fix **15** in one session: **Exterminator** achievement.

## 📡 Ping

In **Contact**, click the antenna or the terminal box. Rings radiate from the antenna tip and you get `64 bytes from ahmed: icmp_seq=1 ttl=64 time=12.3 ms`. The form below "transmits" a packet (opens your email client).

## 🔍 Things printed on the board

Zoom in. The silkscreen has opinions:

- `⚠ HOT · DO NOT TOUCH WHILE COMPILING` under the CPU
- A serial-number sticker: `S/N 0xA5-2026-JR · HIRE-READY`
- An orange **QC PASSED** sticker
- `AHMED.SYS · MB-2026 · REV 2.0 · JUNIOR · GENERALIST · DESIGNED & ASSEMBLED BY AHMED SALHI`
- The analyzer screen shows live logic waveforms
- The portrait TFT display (a 1.8" ST7735, 128×160) shows our SmartSDG podium photo, glitches every few seconds like a real cheap module, and opens AgriSmart when clicked
- The AgriSmart card wears a **silver medal** 🥈

## 📄 The About datasheet

My bio is written as an electronic-component datasheet:

- **Part No.** AS-2026-SWE
- **Pin configuration**: a chip diagram whose pins are my skills
- **Absolute maximum ratings**: coffee 4 cups/day *(exceeding may cause refactors)*, projects deployed to prod: 0 *(see `graveyard`)*…

---

## 🏆 All 12 achievements

| Achievement | How |
| --- | --- |
| Power On | Boot the system |
| Grand Tour | Visit every section |
| Overclocker | Max out the CPU fan |
| Stack Overflow | Reach depth 10 in Stack Overflow |
| Exterminator | Fix 15 bugs in one Bug Hunt session |
| Shell Access | Open the terminal |
| Sudoer | `sudo hire ahmed` |
| Hard Reset | Pull the CMOS battery |
| Lights Out | Turn on night mode |
| ↑↑↓↓←→←→BA | Enter the Konami code |
| Rubber Duck Debugging | Talk to the duck 3 times |
| Necromancer | Visit the `graveyard` |

Progress is saved in your browser (`localStorage`).
