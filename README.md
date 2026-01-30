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

### Running the App

1.  **Start the development server**:
    ```bash
    npm start
    ```
2.  **Open on your phone**:
    -   Download the **Expo Go** app from the Google Play Store (Android) or App Store (iOS).
    -   Ensure your phone and computer are on the **same Wi-Fi network**.
    -   Scan the **QR code** displayed in your terminal using the Expo Go app (Android) or the Camera app (iOS).

## 📱 Usage on Mobile

To get the most out of Purpose Alarm on your phone, follow these steps:

1.  **Grant Permissions**: When you first open the app, it will ask for **Notification Permissions**. This is required so the alarm can ring when the app is in the background or your phone is locked.
2.  **Create an Alarm**: Tap the `+` button and specify:
    -   **Time**: When you want to wake up.
    -   **Purpose**: The specific reason you're waking up (e.g., "Hit the gym", "Finish the presentation"). This will be displayed prominently.
    -   **Days**: Select which days to repeat.
3.  **The Wake-Up Experience**:
    -   When the alarm time is reached, a **high-priority notification** will appear with your "Purpose" as the title.
    -   The app will automatically open to the **Trigger Screen**.
    -   Your purpose is displayed in **extra-large text** at the top of the screen to focus your mind.
4.  **Stopping the Alarm**:
    -   The alarm sound will play continuously.
    -   To stop the sound, you must solve **3 medium-difficulty math puzzles**.
    -   Input the correct answer and tap **Submit Answer**.
    -   The alarm only dismisses once all puzzles are solved!
5.  **Snoozing**: If you have snoozes left, you can tap the **Snooze** button for a 5-minute delay, though we recommend rising with purpose immediately!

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
