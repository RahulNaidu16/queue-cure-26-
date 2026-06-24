# Queue Cure '26 — Clinic Queue Management System

A real-time clinic queue manager built for the Queue Cure '26 hackathon on Wooble. Eliminates paper token slips and shouting by giving receptionists a live dashboard and patients a live waiting room view — both synced instantly via Socket.io.

---

## What it does

**Receptionist screen**
- Add a patient by name and reason — auto-assigns the next token number
- Set average consultation time (used to compute all wait estimates)
- Hit "Call next token" to advance the queue — instantly updates every connected screen
- Remove a patient from the queue if needed

**Patient waiting room**
- Enter your token number to track your position
- See the current token being served, how many are ahead of you, and your estimated wait
- Estimated wait = `position_in_queue × avg_consultation_time` — computed live, never hardcoded
- Alert fires automatically when you're next

---

## Tech stack

| Layer | Technology |
|---|---|
| Frontend | HTML, CSS, Vanilla JS |
| Real-time sync | Socket.io |
| Backend | Node.js + Express |
| Hosting | Vercel / Railway / Render |

---

## How to run locally

```bash
# 1. Clone the repo
git clone https://github.com/YOUR_USERNAME/queue-cure-26.git
cd queue-cure-26

# 2. Install dependencies
npm install

# 3. Start the server
node server.js

# 4. Open in browser
# Receptionist: http://localhost:3000/receptionist
# Patient view:  http://localhost:3000/patient
```

Open both URLs in separate tabs — actions on the receptionist screen update the patient screen in real time with no refresh.

---

## Project structure

```
queue-cure-26/
├── server.js          # Express + Socket.io server, queue state lives here
├── public/
│   ├── receptionist.html   # Receptionist screen
│   ├── patient.html        # Patient waiting room
│   └── style.css           # Shared styles
├── README.md
└── package.json
```

---

## Socket events

| Event | Direction | Description |
|---|---|---|
| `patient:added` | Client → Server | Receptionist adds a patient |
| `next:called` | Client → Server | Receptionist calls next token |
| `queue:state` | Server → All clients | Broadcast after every change |

The `queue:state` payload:
```json
{
  "currentToken": 4,
  "queue": [
    { "token": 5, "name": "Priya Shah", "reason": "Follow-up" },
    { "token": 6, "name": "Arjun Mehta", "reason": "General" }
  ],
  "avgMinutes": 10,
  "done": 3
}
```

Wait time is computed on every client as:
```js
estimatedWait = positionInQueue * avgMinutes
```

---

## Concurrency handling

All queue mutations (`patient:added`, `next:called`) are processed sequentially on the server. Node.js's single-threaded event loop guarantees that even if two receptionists click "Call Next" simultaneously, the second event waits for the first to complete — preventing duplicate token calls or a negative queue length.

Edge case handled: if `next:called` fires on an empty queue, the server returns early with no state change and emits an `error:empty-queue` event back to the sender only.

---

## Evaluation criteria mapping

| Criteria | How it's addressed |
|---|---|
| Live queue updates (40%) | Socket.io `queue:state` broadcast fires on every mutation; no polling |
| Wait time from real data (25%) | `position × avgMinutes`; receptionist sets avgMinutes live |
| Receptionist screen fast & mistake-proof (20%) | Single-field add, shake on empty input, confirm before reset |
| Concurrency & edge cases (15%) | Sequential server processing, empty-queue guard, remove-patient safety |

---

## Hackathon

Built for **Queue Cure '26** hosted on [Wooble](https://wooble.io) — India's portfolio-first hiring platform.