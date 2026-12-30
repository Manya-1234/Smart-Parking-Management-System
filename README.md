# 🅿️ Smart Parking Management System (SPMS)

A browser-based prototype of a campus parking system: live slot map, reservations with a QR pass, gate check-in and check-out, time-based billing and an admin panel.

![HTML5](https://img.shields.io/badge/HTML5-E34F26?logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?logo=javascript&logoColor=black)

> **Note:** This is a frontend-only academic prototype. Sensors, barrier gates and payments are simulated, and data is stored in the browser.

## Features

- **Live slot map** of 24 bays: Standard (12), Compact (6), EV (4) and Accessible (2)
- **Reservation** by manual pick or auto-assign, with vehicle compatibility and number plate validation
- **QR parking pass** with a random token for each booking
- **Gate control** for entry and exit, including early arrival and expired booking checks
- **Billing** by duration and vehicle type, with mock UPI, Card and Wallet payment
- **Admin tools:** sensor simulator, maintenance mode, tariff editing, audit log, manual gate override and CSV copy of payments
- **Demo clock** to skip ahead and try time-based rules
- **In-app test runner** with 17 test cases

## Getting started

No build step or installation is needed.

The QR image uses [qrcodejs](https://github.com/davidshimjs/qrcodejs) from a CDN, so it needs an internet connection. Without it, the pass still shows the token as text.

## Usage

1. **Driver:** enter a number plate (for example `UP14AB1234`), reserve a slot, then click **Scan at entry gate**.
2. Click **+1 hr** to move the demo clock forward.
3. **Gate:** choose a payment method and click **Pay and exit**.
4. **Admin:** manage slots and tariffs, and view revenue and the audit log.
5. **Tests:** click **Run tests**.

## Business rules

| Rule | Value |
| --- | --- |
| Earliest entry | 10 minutes before the arrival time |
| Reservation hold | 30 minutes after the arrival time |
| Free parking | Up to 15 minutes |
| Charging | Per started hour, at the rate locked at booking |

| Vehicle | Rate per hour | Allowed bays |
| --- | --- | --- |
| 2 wheeler | ₹20 | Compact |
| 4 wheeler | ₹40 | Standard, Accessible* |
| EV | ₹60 | EV, Standard, Accessible* |
| Other | ₹50 | Standard |

\* Only when an accessible bay is requested. Rates are sample values and can be changed in the Admin tab.

## Booking lifecycle

```mermaid
stateDiagram-v2
    [*] --> BOOKED: Reserve
    BOOKED --> CHECKED_IN: Entry QR scan
    BOOKED --> CANCELLED: Driver cancels
    BOOKED --> EXPIRED: No-show
    CHECKED_IN --> COMPLETED: Pay and exit
```

## Project structure

```
smart-parking/
├── index.html          # Page structure
├── style.css           # Styling and light/dark theme
├── logic.js            # Booking, gate, billing, sensor and admin rules
├── tests.js            # Test cases
├── app.js              # UI rendering and event handling
├── docs/
│   └── screenshot.png
└── README.md
```

## Testing

The **Tests** tab runs each case on fresh data, so your demo data is not affected.

| Group | Test IDs |
| --- | --- |
| Unit | UT01 to UT06 |
| White-box | WB01, WB02, WB03, WB05 |
| Equivalence partitioning | EP01, EP02 |
| Boundary value | BVA01, BVA02 |
| Integration | IT04 |
| Functional | FT06 |
| Regression | RT01 |

Load and stress testing need a backend and are not covered.

## Limitations

- No server, database or user authentication
- Data stays in one browser (`localStorage`)
- Concurrent booking from multiple users is not handled
- QR codes are not scanned by camera; the gate is simulated with a button or pasted token

## Roadmap

- [ ] Node.js and Express REST API with a database
- [ ] JWT authentication and role-based access
- [ ] Transaction-safe booking to prevent double-booking
- [ ] Real sensor, barrier and payment gateway integration
- [ ] Number plate recognition (ANPR)

## Team

| Name | Role |
| --- | --- |
| Mayank Dhingra | Lead Developer and Architect |
| Manvi Agrawal | System and UI/UX Designer |
| Manya Garg | QA and Testing Engineer |
| Mayank Kumar | Requirements Analyst and Database Engineer |

Built for the Software Engineering Lab, KIET Group of Institutions, 2026.
