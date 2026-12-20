# Vigilo

**Scans everything. Sends nothing.**

Vigilo is an offline, evidence-based security posture scanner for Windows. It reads your security settings, proves every result with the raw value it came from, shows how separate weaknesses chain into real attacks (mapped to MITRE ATT&CK), and gives you a copy-paste fix with an undo command. Nothing ever leaves your computer.

It ships as two parts built from one codebase:

| Part | What it does | Where it runs |
|---|---|---|
| **Vigilo Desktop** | Runs the scan and shows the full dashboard | Your Windows PC (Electron) |
| **Vigilo Web** | Landing page and a live demo on sample data | Vercel or Netlify |

---

## Features

- **Proof for every finding.** Each result lists its evidence: the cmdlet or registry key, the exact property and its value.
- **Never guesses.** Anything that cannot be verified is reported as **Unknown**. Unknown results lower *coverage* and never count as a pass.
- **Attack paths.** Weak checks are chained into realistic attacker stories, each step mapped to a MITRE ATT&CK technique. A path only appears when every weakness it needs is actually present.
- **Exploited first.** Issues linked to vulnerabilities in the CISA Known Exploited Vulnerabilities (KEV) catalog are ranked first. The catalog is bundled offline.
- **Fix and undo.** Every check comes with a fix command, an undo command and an honest note on what could break. Vigilo never runs fixes for you.
- **Transparent demo.** The web demo runs the real engine on clearly labelled sample data from a fictional laptop, with a built-in explanation of how it was made.
- **Drift detection.** Every scan is saved locally. Vigilo shows what changed since the last one, including new startup programs.
- **Tamper-evident history.** Every saved scan is sealed with a SHA-256 hash, so the History screen flags any scan file that was edited later.
- **Professional PDF report.** A branded report with an executive summary, scan details, a priority action plan, attack paths, every finding with its evidence and fixes, a startup inventory and the scoring methodology. It is rendered offline.
- **Interactive 3D orb.** Drag to spin it, click to send a pulse and point at a satellite to see which check it represents.
- **Redaction mode.** The PDF can hide your computer name and user name everywhere, so you can share it safely.
- **Verifiable zero network.** See [Privacy model](#privacy-model).

## The 9 checks

| Check | What it reads | MITRE ATT&CK | CISA KEV |
|---|---|---|---|
| Windows Updates | Newest dated hotfix, pending restart, paused updates, update service | T1203, T1068 | |
| Firewall | Effective (ActiveStore) state of Domain, Private and Public profiles | T1210, T1046 | |
| Disk Encryption | BitLocker status of the system drive | T1005, T1003 | |
| Antivirus Protection | Defender status plus any antivirus registered in Security Center | T1562.001, T1204 | |
| File Sharing (SMB) | SMBv1 server and client, SMB signing | T1210, T1570 | CVE-2017-0144 |
| Accounts & Passwords | Guest account, minimum password length, lockout threshold | T1110, T1078 | |
| Startup Programs | Autoruns matched against malware persistence patterns | T1547.001 | |
| Remote Desktop | RDP enabled, Network Level Authentication, Group Policy overrides | T1021.001, T1110 | CVE-2019-0708 |
| User Account Control | UAC enabled, admin prompt behaviour, secure desktop | T1548.002 | |

Each check also references the matching area of the CIS Microsoft Windows Benchmark by name. Check the exact section numbers against the benchmark version you use, because they change between releases.

---

## Quick start

You need **Node.js 20 or newer** and **Windows 10 or 11** to scan.

```bash
npm install
npm start
```

`npm start` builds the interface and opens the desktop app.

**For full results, run your terminal as Administrator** before `npm start`. Without it, BitLocker and some SMB settings are read through fallback sources at medium confidence, or reported as Unknown.

### Other commands

| Command | What it does |
|---|---|
| `npm start` | Build and launch the desktop app |
| `npm run dev:web` | Run the web site locally with hot reload |
| `npm run build:web` | Build the web site into `dist-web/` |
| `npm test` | Zero-network code guard plus all unit tests |
| `npm run typecheck` | TypeScript type check |
| `npm run dist` | Build a portable `Vigilo.exe` into `release/` |

---

## Deploying the web site

The web build is a static site with no server.

**Vercel:** import the GitHub repo. `vercel.json` already sets the install command, build command, output folder and strict security headers.

**Netlify:** import the repo. `netlify.toml` already contains the same settings.

Before publishing, set your repository link in `src/renderer/config.ts`.

---

## Privacy model

Vigilo makes four separate guarantees, so no single mistake can leak data:

1. **Code guard.** `scripts/check-no-network.mjs` fails `npm test` and CI if any network module, HTTP client, `fetch`, `XMLHttpRequest` or `WebSocket` appears in `src/`.
2. **Runtime kill switch.** The Electron session cancels every `http`, `https`, `ws`, `wss` and `ftp` request. The Privacy Proof screen shows a live counter. Third-party libraries in the bundle (for example three.js loaders) contain network code paths that Vigilo never calls. If one ever ran, the kill switch and the `connect-src 'none'` policy would block it.
3. **Sandboxed interface.** The UI runs with `sandbox`, `contextIsolation` and no Node.js. It can only call a small typed API, and every IPC call checks that it came from the bundled page.
4. **Read-only allowlist.** Only the frozen list of PowerShell probes in `src/shared/probes.ts` can run. The one other command is `Start-Process -Verb RunAs` in `src/main/elevate.ts`, which restarts Vigilo through the normal UAC prompt when the user clicks Restart as Administrator. PowerShell is started by its absolute system path with `-EncodedCommand`, and no user input ever reaches a script. A unit test fails if any probe contains a write verb or a web address.

Scan history lives only in the app's data folder (`%APPDATA%\Vigilo\scans`) and can be deleted from the Privacy Proof screen.

The web site is static files only. Its live demo runs entirely in the browser on sample data.

---

## Accuracy

No scanner can honestly promise perfect accuracy. Vigilo stays as close to it as possible:

- **Effective settings.** It reads the result Windows actually applies (firewall ActiveStore, Group Policy keys for RDP) rather than only local values.
- **Language independent.** It never parses translated text. The Guest account is found by its well-known RID 501, and states are read as enum names.
- **Confidence levels.** Every finding carries high, medium or low confidence based on its evidence source.
- **Heuristics are labelled.** Startup analysis is pattern based, so it can only warn, never fail.
- **Unknown over wrong.** Failed probes, missing data and crashing evaluators all become Unknown.

### Known limits

- Update age is based on installed hotfix dates. Vigilo does not ask Microsoft which updates are missing, because that would need the network.
- Startup analysis covers Run keys and Startup folders, not scheduled tasks or services.
- Password policy applies to local accounts. Microsoft account and Windows Hello PIN sign-ins follow separate rules.

### Validating accuracy yourself

To measure real accuracy, scan several virtual machines with known configurations (Windows 10 and 11, Home and Pro, admin and standard user, domain-joined and not). Record each expected result, then count false positives and false negatives per check.

---

## Project structure

```
src/
  shared/           pure logic used by every part (no node, no browser apis)
    checks/         one file per security check
    engine/         scoring, attack paths, drift, redaction, sealing, validation, kev
    report/         standalone html report builder (escaped, no scripts)
    data/kev.json   bundled kev subset (replace with the official cisa file to refresh)
    probes.ts       the frozen read-only powershell allowlist
    sample.ts       labelled sample data for the demo and tests
    api.ts          typed contract between ui and main process
    types.ts        shared data types
  main/             electron main process: window, security, ipc, scanner, local storage
  preload/          the tiny bridge exposed to the sandboxed ui
  renderer/         react ui: pages, components, web landing page and live demo
tests/              unit tests for every check and engine module
scripts/            build script and the zero-network guard
```

### Updating the KEV catalog

Download the official JSON from CISA's Known Exploited Vulnerabilities page yourself, then either replace `src/shared/data/kev.json` before building, or save it as `kev.json` in `%APPDATA%\Vigilo`. Vigilo never downloads it.

## Tech stack

Electron, React 19, TypeScript, Vite, Tailwind CSS 4, Motion, Three.js with React Three Fiber, Vitest and esbuild.

## License

MIT
