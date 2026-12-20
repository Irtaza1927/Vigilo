<div align="center">

<img src="build/icon.png" alt="Vigilo logo" width="96" />

# Vigilo

**Scans everything. Sends nothing.**

A free, offline security checkup for your Windows PC.

[Download for Windows](https://github.com/Irtaza1927/Vigilo/releases/latest) · [Website and live demo](https://vigilo-azure.vercel.app/) · [Privacy policy](https://vigilo-azure.vercel.app/privacy.html)

</div>

---

## What is Vigilo?

Think of Vigilo as a health checkup for your computer's security.

It looks at the settings that protect your PC, such as your firewall, antivirus and Windows updates, and tells you in plain language what is safe, what is risky and how to fix it.

- **It works completely offline.** Your results never leave your computer. Vigilo blocks its own internet access.
- **It only looks, it never changes anything.** Vigilo reads your settings. If something needs fixing, it shows you how, and you decide.
- **It shows its proof.** Every result tells you exactly what it checked and what it found, so you never have to just trust it.
- **It is free and open source.** Anyone can read the code to see what it does.

Want to see it before installing? Try the [live demo](https://vigilo-azure.vercel.app/). It uses sample data from a made-up laptop and does not scan your PC.

---

## What Vigilo checks

| Check | In simple words |
|---|---|
| **Windows Updates** | Is your PC getting security updates? |
| **Firewall** | Is the wall that blocks unwanted connections turned on? |
| **Disk Encryption (BitLocker)** | If your laptop is stolen, are your files locked? |
| **Antivirus Protection** | Is an antivirus running and up to date? |
| **File Sharing (SMB)** | Is an old, dangerous file sharing feature switched off? |
| **Accounts and Passwords** | Does Windows require strong passwords and block guessing? |
| **Startup Programs** | Is anything suspicious starting with Windows? |
| **Remote Desktop** | Can someone control your PC over the network? |
| **User Account Control** | Does Windows ask before programs make big changes? |

---

## Option 1: Download and run (easiest, no technical skills needed)

**You need:** a PC with Windows 10 or Windows 11.

### Step 1: Download

1. Go to the [latest release page](https://github.com/Irtaza1927/Vigilo/releases/latest).
2. Under **Assets**, click **Vigilo-1.0.0-Windows-Portable.exe**.
3. Wait for the download to finish (about 110 MB).

There is nothing to install. The file you downloaded *is* the app.

### Step 2: Open it as administrator

Administrator rights let Vigilo read every setting. Without them, a few checks (like BitLocker) will say **Unknown**.

1. Open your **Downloads** folder.
2. **Right-click** the Vigilo file.
3. Choose **Run as administrator**.
4. Windows asks *"Do you want to allow this app to make changes?"* Click **Yes**.

> Vigilo does not make changes. Windows asks this question for any app that runs as administrator.

### Step 3: If Windows shows a warning

Vigilo is new and not yet digitally signed, so Windows may be careful with it. This is normal for new apps.

**If you see "Windows protected your PC":**
1. Click **More info**.
2. Click **Run anyway**.

**If you see a message about Smart App Control with only an OK button:**
Windows does not let unsigned apps run while Smart App Control is on. Use [Option 2](#option-2-run-from-the-source-code) instead. We are working on signing the app so this goes away.

### Step 4: Scan

1. Click **Scan**.
2. Wait about 10 to 30 seconds.
3. Read your score and results. Click any result to see the proof and the fix.

### Optional: Check that your download is genuine

This makes sure the file was not changed by anyone. Open **PowerShell** in your Downloads folder and run:

```powershell
Get-FileHash .\Vigilo-1.0.0-Windows-Portable.exe -Algorithm SHA256
```

The result must match the SHA-256 shown on the release page.

---

## Option 2: Run from the source code

Use this if the download is blocked on your PC, or if you want to build Vigilo yourself. It takes about 10 minutes the first time.

### Step 1: Install Node.js (one time only)

1. Go to [nodejs.org](https://nodejs.org/).
2. Download the **LTS** version (version 22 or newer).
3. Open the installer and click **Next** on every screen, keeping the default options.

### Step 2: Get the code

Pick **one** of these:

**A. Without Git (easiest)**
1. Open the [Vigilo GitHub page](https://github.com/Irtaza1927/Vigilo).
2. Click the green **Code** button, then **Download ZIP**.
3. Right-click the ZIP file and choose **Extract All**.

**B. With Git**
```powershell
git clone https://github.com/Irtaza1927/Vigilo.git
```

### Step 3: Open a terminal in the Vigilo folder

1. Open the Vigilo folder in File Explorer (the one that has `package.json` inside).
2. Click the address bar at the top, type `powershell` and press **Enter**.

For full results, open PowerShell as administrator instead: search **PowerShell** in the Start menu, right-click it, choose **Run as administrator**, then go to the folder with `cd "C:\path\to\Vigilo"`.

### Step 4: Install and start

Type these one at a time and press **Enter** after each:

```powershell
npm install
npm start
```

- `npm install` downloads what Vigilo needs. It runs only once and can take a few minutes.
- `npm start` opens Vigilo. Use this every time you want to open it again.

### Having trouble?

| Problem | Fix |
|---|---|
| `npm is not recognized` | Node.js is not installed, or you need to close and reopen PowerShell after installing it. |
| `running scripts is disabled on this system` | Run `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`, type **Y**, then try again. |
| `npm install` stops while downloading Electron | Your internet connection dropped. Run `npm install` again. |
| Some results say **Unknown** | Start PowerShell as administrator, as explained in Step 3. |

Still stuck? [Open an issue](https://github.com/Irtaza1927/Vigilo/issues) and describe what you see.

---

## Your privacy

- Vigilo blocks all of its own internet connections. Scan results cannot be sent anywhere.
- Your scan history is saved only on your PC, in `%APPDATA%\Vigilo`. You can delete it any time from the **Privacy** page in the app.
- PDF reports are created only when you choose to export one. You can hide your computer name and user name before saving.
- No accounts, no ads, no tracking.

Read the full [privacy policy](https://vigilo-azure.vercel.app/privacy.html).

---

## Features

- **Proof for every result.** Each finding shows the exact setting it read and the value it found.
- **Never guesses.** If something cannot be checked, it says **Unknown** instead of pretending it passed.
- **Attack paths.** Shows how separate weak settings could be combined by an attacker, step by step, mapped to MITRE ATT&CK.
- **Known exploits first.** Problems linked to vulnerabilities on the CISA Known Exploited Vulnerabilities list are shown at the top.
- **Fix and undo.** Every problem comes with a fix command, an undo command and an honest note about what the fix could affect. Vigilo never runs fixes for you.
- **History and changes.** Every scan is saved locally, so you can see what changed since last time.
- **Tamper detection.** Saved scans are sealed with a SHA-256 hash, so edited scan files are flagged.
- **PDF report.** A professional report with a summary, action plan, attack paths and every finding with its proof.

---

## For developers

### Commands

| Command | What it does |
|---|---|
| `npm start` | Build and launch the desktop app |
| `npm run dev:web` | Run the website locally with hot reload |
| `npm run build:web` | Build the website into `dist-web/` |
| `npm test` | Zero-network code guard plus all unit tests |
| `npm run typecheck` | TypeScript type check |
| `npm run dist` | Build the portable exe into `release/` |

### How the privacy guarantees work

Vigilo has four separate layers, so no single mistake can leak data:

1. **Code guard.** `scripts/check-no-network.mjs` fails `npm test` and CI if any network module, HTTP client, `fetch`, `XMLHttpRequest` or `WebSocket` appears in `src/`.
2. **Runtime kill switch.** The Electron session cancels every `http`, `https`, `ws`, `wss` and `ftp` request. The Privacy page in the app shows a live counter.
3. **Sandboxed interface.** The UI runs with `sandbox`, `contextIsolation` and no Node.js. It can only call a small typed API, and every IPC call checks that it came from the bundled page.
4. **Read-only allowlist.** Only the frozen list of PowerShell probes in `src/shared/probes.ts` can run. The one other command is `Start-Process -Verb RunAs` in `src/main/elevate.ts`, used only when the user clicks Restart as Administrator. PowerShell is started by its absolute path with `-EncodedCommand`, and no user input ever reaches a script. A unit test fails if any probe contains a write verb or a web address.

### Accuracy

- **Effective settings.** Reads what Windows actually applies (firewall ActiveStore, Group Policy keys for RDP), not only local values.
- **Language aware.** The Guest account is found by its well-known RID 501 and states are read as enum names. Password policy is matched by label with a fixed-position fallback for non-English Windows.
- **Confidence levels.** Every finding carries high, medium or low confidence based on its evidence source.
- **Unknown over wrong.** Failed probes, missing data and crashing checks all become Unknown.

**Known limits:** update age is based on installed hotfix dates (Vigilo does not ask Microsoft what is missing, because that needs the network). Startup analysis covers Run keys and Startup folders, not scheduled tasks or services. Password policy applies to local accounts, not Microsoft account or Windows Hello PIN sign-ins.

### Check reference

| Check | What it reads | MITRE ATT&CK | CISA KEV |
|---|---|---|---|
| Windows Updates | Newest dated hotfix, pending restart, paused updates, update service | T1203, T1068 | |
| Firewall | Effective state of Domain, Private and Public profiles | T1210, T1046 | |
| Disk Encryption | BitLocker status of the system drive | T1005, T1003 | |
| Antivirus Protection | Defender status plus any antivirus registered in Security Center | T1562.001, T1204 | |
| File Sharing (SMB) | SMBv1 server and client, SMB signing | T1210, T1570 | CVE-2017-0144 |
| Accounts and Passwords | Guest account, minimum password length, lockout threshold | T1110, T1078 | |
| Startup Programs | Autoruns matched against malware persistence patterns | T1547.001 | |
| Remote Desktop | RDP enabled, Network Level Authentication, Group Policy overrides | T1021.001, T1110 | CVE-2019-0708 |
| User Account Control | UAC enabled, admin prompt behaviour, secure desktop | T1548.002 | |

### Project structure

```
src/
  shared/           pure logic used by every part (no node, no browser apis)
    checks/         one file per security check
    engine/         scoring, attack paths, drift, redaction, sealing, validation, kev
    report/         standalone html report builder used for the pdf
    data/kev.json   bundled kev subset
    probes.ts       the frozen read-only powershell allowlist
    sample.ts       labelled sample data for the demo and tests
  main/             electron main process: window, security, ipc, scanner, storage
  preload/          the small bridge exposed to the sandboxed ui
  renderer/         react ui: app pages, components, website and live demo
public/             favicon and privacy policy page
build/              app and tile icons
tests/              unit tests for every check and engine module
scripts/            build script and the zero-network guard
```

### Deploying the website

The website is static files only. Import the repo on **Vercel** or **Netlify**. `vercel.json` and `netlify.toml` already set the build command, output folder and strict security headers.

### Tech stack

Electron, React 19, TypeScript, Vite, Tailwind CSS 4, Motion, Three.js with React Three Fiber, Vitest and esbuild.

---

## License

[MIT](LICENSE). Made by Irtaza Zahid.
