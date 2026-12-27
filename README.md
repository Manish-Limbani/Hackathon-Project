# Hackathon-Project

A local English and Tamil identity wallet for practicing selective disclosure. Use fictional aliases, unique throwaway passwords and the two supplied profiles only. No Aadhaar input, government verification, UIDAI connection or monitoring outside this application. Email and phone verification are visibly simulated.

![Desktop homepage](docs/screenshots/home.png)

## Windows and VS Code

Install 64-bit Python 3.11, Node 24 with npm, Git and VS Code with the Python extension. Open this folder in VS Code. In a PowerShell terminal at this root run the following commands. If py is unavailable, use the full path to Python 3.11 instead of py -3.11.

```powershell
py -3.11 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
Copy-Item .env.example .env -NoClobber
Push-Location frontend
npm.cmd ci
npm.cmd run build
Pop-Location
.\.venv\Scripts\python.exe -m backend.app
```

Visit http://127.0.0.1:5019/ and use Ctrl+C in the terminal to stop. Choose the .venv interpreter in VS Code. For live frontend development run npm.cmd run dev inside frontend in a second terminal and open the printed 127.0.0.1 URL. Vite proxies /api to Waitress. Use the built version for header testing. Rebuild after UI edits. A fresh checkout creates database/storage/demo.sqlite and local.key automatically. Preserve both across restarts. Never upload them. No default credentials.

## Five-minute walkthrough

1. Create a fictional alias such as meena_trial and a fresh password. Use Fill fictional example. Generate the two simulated codes and type each into its own field. No real contact data is needed.
2. Select Assistant and type age. Review the proposed 18+ answer, then explicitly confirm. Alternatively select Share, choose fields and a duration and review. Kavin Demo demonstrates a negative age result.
3. Copy the temporary code before leaving. Paste it in Verifier portal, including from a private window. A QR reader opens the verifier link. Anyone holding it can redeem repeatedly until expiry or revocation.
4. Open History, revoke the permission and try the same code again. Refresh Security to see the blocked attempt. Revocation cannot remove copies already seen.
5. Create another verified alias in a different browser profile. Add that alias in Security. The helper can see only the owner's alias and alert count on their Security screen. Remove the helper to end access.
6. Try Tamil, keyboard-only navigation, larger text and contrast. Read aloud needs a local installed voice. Voice recognition can involve a browser provider. Use only listed navigation commands. On a verified account open Accessibility and start the camera to try ISL number shortcuts. Use a plain background and upright hand, then press Read sign. All actions have button alternatives.

## Tests and checks

Use another terminal at the root after the build. Tests use isolated in-memory databases. The optional Chromium test serves its own copy on port 5018 and refreshes the homepage screenshot.

```powershell
$python = ".\.venv\Scripts\python.exe"
& $python -m pip install bandit pip-audit playwright
& $python -m pip check
& $python -m pytest -q
& $python -m bandit -r backend
& $python -m pip_audit
& $python -m playwright install chromium --only-shell
& $python -m tests.browser
Push-Location frontend
npm.cmd audit
Pop-Location
```

See [architecture and data model](docs/diagrams/architecture.md), [module notes and risks](docs/project-documentation/design.md), [checklist and results](docs/project-documentation/progress.md) and [SQLite DDL](database/schema/schema.sql). Review the outstanding dependency finding before any broader use.

## Team disclosure

OpenAI Codex generated the implementation, illustration, tests and documentation and ran local checks. The assistant in the application is a deterministic LangGraph workflow. No hosted generative model is needed. The team must review, understand, test and customize this code, validate translations and accessibility with intended users, verify third-party licenses, check hackathon rules and disclose AI assistance accurately. Do not claim independent human authorship, certification or production readiness.
## HackForge problem 10 · The Digital Barrier

A person at a service counter may struggle to read a long form and hand over a full card just to prove age. Demonstrate choosing 18+ alone in Tamil using guided prompts, reviewing the answer and revoking a link. Compare completion time, errors and unnecessary disclosure with a manual form in voluntary fictional-data trials. Record actual observations. Scaling would require validated language and gesture support, HTTPS, secure key management and independent accessibility testing.

Use Fill fictional example or type invented details. Verification signs you in automatically. Choose Text, Voice (automatic five-second yes/no prompts) or Sign language (one index finger includes, two fingers skip). Review checkboxes before confirming. Offline text QR embeds the selected values permanently and cannot be tracked or revoked. Use a scanner supporting plain text. Default temporary QR opens a link on this PC. For a trusted private demo network only, set DEMO_LAN_IP in .env to your PC Wi-Fi IPv4 address before starting. This exposes the viewer and redemption on HTTP port 5020. Both devices need network access. Never use real data. WALLET_PORT overrides 5019.

### Submission checklist from the supplied guidelines

- [ ] Every member participates, reviews, tests, modifies and explains the work. Record names, actual contributions, changes and evidence here before submission. AI-generated work cannot be submitted unchanged.
- [ ] Add GitHub URL, live deployment if applicable, screenshots and AI assistance declaration. Demonstrate a working prototype.
- [ ] Prepare 8–12 slides and export PDF. Cover team, problem, existing approach, limitations, proposal, uniqueness, stack, architecture, demo, real-world impact, future scope and conclusion. Include links and contributions.
- [ ] Explain the judging priorities. Solution, innovation, functionality and technical implementation total 60 marks. Problem analysis, existing system and feasibility total 30. Presentation and teamwork total 10.



## Updated voice and sign controls

Use the loopback wallet in desktop Chrome or Edge and grant microphone and camera permissions. Check Windows Privacy settings and select the physical microphone instead of a virtual input. After verification choose Voice. Voice automatically asks each question. Say yes or no within five seconds after the prompt. Silence skips the field. Pause or repeat as needed and review before sharing. The local server processes a five-second clip in memory with the bundled Vosk small US English 0.15 model from https://alphacephei.com/vosk/models (Apache 2.0). Tamil browser recognition requires support from the browser and may use an online provider. English local answers also work with the Tamil interface.

In Sign language press Start camera. One upright index finger includes a field. Index and middle fingers skip. Hold until confirmed, lower your hand until ready, then repeat. The wallet sends frames to this computer until stopped or the selection ends. Review checkbox values before sharing. The separate Accessibility menu uses single captures for navigation. No full ISL translation is provided.

Chromium simulated device test used a Windows synthetic yes recording and a repeated MediaPipe victory photo. It verified inclusion of Name, skipping Date of birth and completing the QR flow. Physical hardware and Tamil voice quality still need user testing.

## Phone QR launch

After setup and the frontend build, run .\start-phone.ps1 in PowerShell instead of the usual backend command. Use a trusted Wi-Fi network and fictional data only. The wallet stays on 127.0.0.1:5021 and HTTP port 5020 serves the viewer and code redemption. Connect both devices to the same network, generate a fresh code, then scan and tap the link. Restart after network changes. Client isolation and firewalls can block access. Use Offline text QR for a permanent, untracked copy if needed.
