## Vigilo v1.0.0

First public release of Vigilo, an offline security scanner for Windows 10 and 11.
Scans everything. Sends nothing.

### Download
**Vigilo-1.0.0-Windows-Portable.exe** below. No installation needed, just run it.

### What it checks
Windows Update, Firewall, BitLocker, Microsoft Defender, SMB, startup programs, Remote Desktop, User Account Control and local password policy.

### Features
- Security score with evidence for every result
- MITRE ATT&CK attack paths
- Scan history and drift detection
- Fix and undo commands for every problem
- PDF report with optional redaction
- Fully offline, no accounts, no tracking

### Run as administrator for full results
Without admin rights, some checks (such as BitLocker) show as Unknown.
Right-click the exe and choose **Run as administrator**, or use the **Restart as Administrator** button inside the app.

### Windows warnings
This build is not code signed yet, so Windows may warn you.
- **"Windows protected your PC" (SmartScreen):** click **More info**, then **Run anyway**.
- **Smart App Control blocks it (only an OK button):** Windows does not allow unsigned apps while Smart App Control is on. You can run Vigilo from source instead (see below). Code signing is planned.

### Run from source
Requires Node.js 22 or later. Step by step help for beginners is in the [README](https://github.com/Irtaza1927/Vigilo#option-2-run-from-the-source-code).

    git clone https://github.com/Irtaza1927/Vigilo.git
    cd Vigilo
    npm install
    npm start

### Verify your download
SHA-256: `355d84e67abb74f5847ba4bee6117ad51988f9b13ee45472cc6efd70737841a9`

Check it in PowerShell:

    Get-FileHash .\Vigilo-1.0.0-Windows-Portable.exe -Algorithm SHA256

### Privacy
Vigilo blocks its own network access and keeps scan history only on your PC. Read the full [privacy policy](https://vigilo-azure.vercel.app/privacy.html).
