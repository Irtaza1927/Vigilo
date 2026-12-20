# Publishing Vigilo to the Microsoft Store

Copy and paste guide for the Partner Center submission.

## 1. Package identity

Partner Center > Apps and games > Vigilo > Product management > Product identity.
Copy these three values into `package.json` > `build` > `appx`:

| Partner Center field | package.json key |
| --- | --- |
| Package/Identity/Name | `identityName` |
| Package/Identity/Publisher (starts with `CN=`) | `publisher` |
| Package/Properties/PublisherDisplayName | `publisherDisplayName` |

Then build:

```powershell
npm run dist:store
```

The upload file is `release\Vigilo 1.0.0.appx`. Do not sign it yourself. The Store signs it.

## 2. Pricing and availability

- Markets: all markets
- Visibility: public
- Pricing: free

## 3. Properties

- Category: Security (if not listed, Utilities and tools)
- Privacy policy URL: `https://YOUR-SITE.vercel.app/privacy.html`
- Website: `https://YOUR-SITE.vercel.app`
- Support contact: `https://github.com/Irtaza1927/Vigilo/issues`
- System requirements: Windows 10 version 1809 or later, x64

## 4. Age ratings

Answer No to every question about violence, sexual content, gambling, user interaction, sharing location, purchases and personal data sharing. The app has no chat, no accounts and no network use.

## 5. Store listing (English, United States)

**Product name:** Vigilo

**Short description:**
Offline security scanner for Windows. Scans everything. Sends nothing.

**Description:**

Vigilo checks your Windows PC for the security settings attackers look for first, and explains every result in plain language.

It runs nine read-only checks: Windows Update, Firewall, BitLocker, Microsoft Defender, SMB, startup programs, Remote Desktop, User Account Control and local password policy. Every result shows the exact evidence it was based on, so you can see why it passed or failed. If something is wrong, Vigilo gives you the fix and the command to undo it.

Vigilo works completely offline. It blocks its own network access, has no account, no ads and no tracking, and keeps your scan history only on your PC.

Features:
- Security score and grade with evidence for every check
- Attack paths that show how weak settings combine, mapped to MITRE ATT&CK
- History and drift, so you can see what changed between scans
- Step by step fixes, each with an undo command
- Professional PDF report with optional redaction of computer and user names
- Free and open source under the MIT License

Some checks, such as BitLocker, need administrator rights to read. Vigilo works without them and tells you which results were limited.

**Features (one per line):**
- Nine read-only Windows security checks
- Evidence shown for every result
- Fix and undo commands for every problem
- MITRE ATT&CK attack paths
- Scan history and drift detection
- PDF report with redaction
- Fully offline, no tracking

**Keywords:** security scanner, windows security, hardening, privacy, offline, firewall, bitlocker, defender

**Screenshots:** at least 1, ideally 4, size 1366 x 768 or larger. Suggested: Overview, Findings, Attack Paths, Export.

**Copyright:** Copyright 2026 Irtaza Zahid

## 6. Submission options

**Restricted capability justification (runFullTrust):**

Vigilo is a desktop Win32 app built with Electron and packaged as MSIX through the Desktop Bridge. The runFullTrust capability is required for every packaged desktop app. Vigilo uses it to run built-in, read-only Windows tools (PowerShell cmdlets and net.exe) that report the device's security settings. It does not change system settings, does not install services and does not use the network.

**Notes for certification:**

Vigilo is an offline security posture scanner. To test: open the app and click Scan. The scan takes about 10 to 30 seconds and shows a score and findings. No account or sign-in is needed. The app blocks its own network access by design, so no internet connection is used. Running as administrator is optional; without it, a few checks (for example BitLocker) show as Unknown, which is expected. All fix commands are shown as text for the user to copy and are never run by the app.
