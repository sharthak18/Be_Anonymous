# 🛡️ Anonymus — Local Open-Source Data Broker Opt-Out Engine

**Anonymus** is a fully free, open-source, local-first privacy engine designed to systematically wipe your digital footprint and suppress your private information from the internet. It serves as a self-hosted alternative to paid subscription tools like Incogni or DeleteMe.

Unlike commercial tools that require you to upload your sensitive credentials (SSNs, addresses, and ID cards) onto third-party cloud servers, **Anonymus operates 100% locally on your computer**. No telemetry, no external trackers, and no remote databases. Your personal data never leaves your machine.

---

## ✨ Features

- **50 Pre-Curated Data Brokers**: Covering B2B prospecting tools (ZoomInfo, Apollo, Lusha), marketing lists (Acxiom, Epsilon), property lookup databases (Ownerly), and consumer people search sites (Spokeo, Whitepages, BeenVerified).
- **Automated SMTP Sending**: Input your personal mailbox coordinates and automatically dispatch legally binding CCPA/GDPR removal requests directly from your own email. 
- **Real-Time Transmission Console**: Monitor active connections, handshakes, and email transmission steps on a live feedback console.
- **PII Quick-Copy Helper Sheets**: Standardized clipboards that let you copy names, addresses, and telephone details with a single click to paste onto brokers requiring manual web-forms.
- **Dynamic Profile Manager**: Supports multiple target email identities, phone numbers, and regional legal frameworks (CCPA for US/California, GDPR for Europe/UK, or General Privacy Acts).
- **100% Secure Local Storage**: All personal details, credentials, and progress tracking records are written to a localized JSON vault, fully protected from public exposure.

---

## 🏗️ Architecture

Anonymus is split into a modular client-server layout running entirely on localhost:

- **Frontend**: Built with **React 19, TypeScript, and Vite**. Styled with responsive Vanilla CSS featuring smooth glassmorphism, responsive visual gauges, and active micro-animations.
- **Backend**: Built with **Node.js, Express, and Nodemailer**. Executes SMTP connections and handles disk I/O operations dynamically.

---

## 🚀 Quick Start Guide

### 1. Prerequisites
Ensure you have [Node.js](https://nodejs.org/) (v18 or higher) installed on your machine.

### 2. Clone and Install Dependencies
Navigate into your project directory and install the required modules:

```bash
# Clone the repository
git clone https://github.com/yourusername/anonymus-opt-out.git
cd anonymus-opt-out

# Install client dependencies
npm install

# Install server dependencies
cd server
npm install
cd ..
```

### 3. Start the Application
Run both the React client and Express backend concurrently with one command:

```bash
npm run dev
```

- **Client dashboard**: [http://localhost:5173](http://localhost:5173)
- **Local API server**: [http://localhost:5000](http://localhost:5000)

---

## 🔒 Security & Privacy Guarantees

We take your security seriously:
- **No Remote Tracking**: Zero remote database links or tracking coordinates are embedded.
- **Git Safety**: The project's `.gitignore` is pre-configured to ignore `server/data/` entirely. Your personal profile (`profile.json`) and progress ledger (`progress.json`) **will never be accidentally committed to GitHub**.
- **No Third-Party Access**: All emails originate straight from *your* mailbox, eliminating third-party mail-relays.

---

## ⚙️ Setting Up SMTP App Passwords

To enable automated single-click email suppression, you need to use an **App Password** from your email provider:

- **Google (Gmail)**: 
  1. Enable 2-Step Verification in your Google Account.
  2. Search for **App Passwords** in your account settings.
  3. Generate a password for "Mail" and select "Other/Custom name".
  4. Paste the 16-character code into the SMTP Password field in Anonymus.
- **Microsoft (Outlook / Hotmail)**: 
  1. Navigate to Account Security > Advanced Security Options.
  2. Scroll to **App Passwords** and select *Create a new app password*.
- **Custom Domains**: Use the standard SMTP coordinates provided by your cPanel/webmail dashboard.

---

## 🤝 Contributing

Contributions to add more data brokers, refine email templates, or optimize styling are highly welcome! Feel free to open issues or submit pull requests. Let's make digital privacy accessible to everyone.

## 📄 License

Distributed under the **MIT License**. See `LICENSE` for more details.
