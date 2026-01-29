# 🚀 Purpose Alarm

**Wake up with intention. Rise with purpose.**

Purpose Alarm is not just another alarm clock; it's a productivity-focused mobile application designed to ensure you start your day by reminding you of *why* you're waking up. Built with **React Native** and **Expo**, it features a stunning, modern dark theme with glassmorphic elements and high-energy gradients.

![Purpose Alarm Hero](https://via.placeholder.com/800x400/0F172A/8A2BE2?text=Purpose+Alarm+-+Rise+and+Shine)

## ✨ Features

- **🎯 Purpose-Driven Alarms**: Every alarm requires a "Purpose" statement. The first thing you see when the alarm rings is the reason you set it.
- **🎨 Premium UI/UX**:
  - Vibrant **Linear Gradients**.
  - **Glassmorphism** design for cards and inputs.
  - Smooth **Micro-animations** (Heartbeat effect on trigger).
  - Modern **Dark Mode** optimized for OLED screens.
- **🎵 Custom Sounds**: Select any audio file from your device to wake up to your favorite track.
- **🧩 Dismissal Challenges**: Stop "snooze-abuse" with forced **Math Challenges**. You must be awake enough to solve math problems before the sound stops!
- **📱 Platform Optimized**:
  - **iOS/Android**: Full native experience with high-priority notifications.
  - **Web Support**: Graceful fallbacks for browser usage (Prompt-based time entry and confirmations).

## 🛠️ Tech Stack

- **Framework**: [React Native](https://reactnative.dev/) with [Expo](https://expo.dev/)
- **Language**: [TypeScript](https://www.typescriptlang.org/)
- **Icons**: [Lucide React](https://lucide.dev/)
- **Styling**: Vanilla StyleSheet with CSS-in-JS
- **Storage**: AsyncStorage for persistence
- **Dates/Time**: [Day.js](https://day.js.org/)
- **Animations**: React Native Animated API

## 🚀 Getting Started

### Prerequisites

- Node.js (v18 or later)
- npm or yarn
- Expo Go app on your mobile device (for testing)

### Installation

1. **Clone the repository**:
   ```bash
   git clone <repository-url>
   cd purpose_alarm
   ```

2. **Install dependencies**:
   ```bash
   npm install
   ```

3. **Start the development server**:
   ```bash
   npm start
   ```

4. **Run the app**:
   - For **Mobile**: Scan the QR code displayed in the terminal with your phone.
   - For **Web**: Press `w` in the terminal.
   - For **Android**: Press `a`.
   - For **iOS**: Press `i`.

## 📂 Project Structure

```text
purpose_alarm/
├── src/
│   ├── components/       # Reusable UI components
│   ├── constants/        # Theme, Colors, Spacing
│   ├── models/           # TypeScript Interfaces
│   ├── navigation/       # App Navigation setup
│   ├── screens/          # Main Screen components
│   └── services/         # Audio, Logic, and Storage services
├── assets/               # Images and default sounds
└── App.tsx               # Root component
```

## 🤝 Contribution

Contributions are welcome! Please feel free to submit a Pull Request or open an issue for any bugs or feature requests.

---

**Built with ❤️ for a more purposeful morning.**
