**Proximity Detection Monitor**

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](https://opensource.org/licenses/MIT) [![ESP32](https://img.shields.io/badge/Platform-ESP32-green)](https://www.espressif.com/en/products/socs/esp32) [![Built with Next](https://img.shields.io/badge/Frontend-Next-blue)](https://Nextjs.org/) [![JSON API](https://img.shields.io/badge/API-JSON-orange)](#api)

> _"Advanced IoT solution for real-time proximity monitoring and space availability tracking!"_

![Demo](firefox_Tx0YNFWXc2.gif)

---
## Table of Contents
1. [Overview](#overview)
2. [Features](#features)
3. [Hardware Requirements](#hardware-requirements)
4. [Wiring & Pinout](#wiring--pinout)
5. [Software Setup](#software-setup)
   - ESP32 Firmware
   - NextJs Dashboard
6. [Installation & Usage](#installation--usage)
7. [Web API & JSON Format](#web-api--json-format)
8. [Architecture Diagram](#architecture-diagram)
9. [Contributing](#contributing)
10. [License](#license)

---

## Overview
A compact, Wi‑Fi enabled proximity detection system built on the ESP32, equipped with six HC‑SR04 ultrasonic transducers and status indicators. It serves real‑time space availability data as JSON and integrates seamlessly with a NextJs front‑end dashboard for live visualization.

---

## Features
- **Real‑time Monitoring**: Polls every 2 seconds via HTTP GET
- **Transducer Autodetect**: Automatically detects which ultrasonic transducers are connected
- **Visual Indicators**: On‑board LEDs show availability status
- **Rich Front‑end**: NextJs + Framer Motion dashboard with animated status cards
- **Resilient**: Handles transducer disconnects and network failures gracefully
- **Extensible**: JSON API for integration with Node‑RED, Home Assistant, etc.

---

## Hardware Requirements
| Component              | Quantity | Notes                     |
|------------------------|:--------:|---------------------------|
| ESP32 Dev Board        |    1     | Wemos Lolin, DevKitC, etc |
| HC‑SR04 Ultrasonic     |    6     | Sensor range 2–400 cm     |
| LEDs + 220 Ω Resistors |    6     | Any color                 |
| Breadboard & Jumper Wires | —     | For prototyping           |
| Power Supply           | 5 V @ 1 A | For sensors; 3.3 V for ESP|

---

## Wiring & Pinout
| Unit | TRIG (GPIO) | ECHO (GPIO) | LED (GPIO) |
|:----:|:-----------:|:-----------:|:----------:|
| 1    | 13          | 12          | 2          |
| 2    | 14          | 27          | 4          |
| 3    | 26          | 25          | 15         |
| 4    | 33          | 32          | 16         |
| 5    | 5           | 18          | 17         |
| 6    | 19          | 21          | 22         |

<details>
<summary>Mermaid Diagram</summary>

```mermaid
flowchart LR
  subgraph Unit1[Unit 1]
    T1(TRIG GPIO13) -->|Pulse| HC1((HC-SR04))
    HC1 -->|Echo| E1(ECHO GPIO12)
    LED1[LED @ GPIO2]
    HC1 -->|Detect| LED1
  end
  %% Repeat for all six
```
</details>

---

## Software Setup

### ESP32 Firmware
1. Clone this repository.
2. Open `SmartParking.ino` in Arduino IDE or PlatformIO.
3. Adjust network credentials and pin arrays if needed.
4. Flash to ESP32 at 115200 baud.
5. Open Serial Monitor to view detected transducers and IP address.

### Next Dashboard
1. Navigate to `/web-dashboard` folder.
2. Install dependencies:
   ```bash
   npm install
   ```
3. Start dev server:
   ```bash
   npm run dev
   ```
4. Enter ESP32 IP when prompted and watch units animate live.

---

## Installation & Usage
1. Wire hardware as per the pinout above.
2. Power on ESP32 and transducers.
3. Flash firmware and connect ESP to Wi‑Fi.
4. Note the IP printed in Serial Monitor.
5. Launch dashboard and input IP.
6. Enjoy real‑time availability visualization!

---

## Web API & JSON Format
**Endpoint:** `http://<ESP32_IP>/`

```json
{
  "data_type": "space_availability",
  "spaces": [
    { "identifier": 1, "in_use": true, "range_cm": 32.5, "active": true },
    { "identifier": 2, "in_use": false, "range_cm": 120.1, "active": true },
    …
  ]
}
```

- **identifier**: Unit number (1–6)
- **in_use**: `true` if range < 50 cm
- **range_cm**: Measured distance (−1 if no transducer)
- **active**: `true` if transducer is detected

---

## Architecture Diagram
```mermaid
flowchart TD
  ESP32[ESP32 MCU]
  subgraph Transducers
    HC1 & HC2 & HC3 & HC4 & HC5 & HC6
  end
  ESP32 --> Transducers
  ESP32 -->|Wi‑Fi| Router[Wi‑Fi Router]
  Router -->|HTTP GET| Browser[NextJs Dashboard]
```

---

## Contributing
Contributions are welcome! Please:
1. Fork the repository.
2. Create a feature branch.
3. Submit a PR with clear description.

---

## License
This project is licensed under the MIT License. See [LICENSE](./LICENSE) for details.

---

> Enjoy building!_
