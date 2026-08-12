# AI-Proctored Online Examination Platform with Intelligent Performance Evaluation

A modern, full-stack, enterprise-grade digital assessment application built with React, Vite, Tailwind CSS, and Firebase. This is the implementation of **Milestone 1**, which delivers core security architectures, authentication portals, and navigation layouts while laying out the structured files for future features.

---

## 🚀 Project Overview

The **AI-Proctored Online Examination Platform** establishes integrity-governed digital testing. It empowers academic institutions with distinct portals tailored for Students, Faculty, and Admin.

### Milestone 1 Key Deliverables:
- **Comprehensive Auth Portals**: Independent, specialized login portals for Student, Faculty, and Admin alongside a registration portal for new Students.
- **Role-Based Guards**: React Context Auth API integrated with routing guards (`ProtectedRoute`, `RoleRoute`) to restrict unauthorized portal access.
- **Adaptive Database Modes**: Seamlessly initialized Firebase client SDK which gracefully cascades to a high-fidelity **Offline Sandbox Simulation** (utilizing local storage) if live credentials are not present in `.env`, ensuring 100% interactive testing out of the box.
- **Modular Sidebar Layout**: Ready-to-use, responsive sidebars fitted with mock locks and milestone identifiers mapping the future development pipeline.
- **Secure Security Rules**: Production-ready Firestore Security rules matching rigorous governance requirements.

---

## 🛠️ Technology Stack

- **Frontend Core**: React 19, TypeScript, React Router DOM v7
- **Style Engine**: Tailwind CSS v4, Lucide React (vector iconography)
- **Animation Suite**: Motion (React-specific framer transitions)
- **Database & Services**: Firebase Client SDK (Auth & Cloud Firestore)
- **Local Sandbox Cache**: MockFirebaseStore Engine

---

## 📂 Folder Structure

The code adheres to clean modular principles, separating business logic, state contexts, layouts, and routing components:

```text
src/
├── types.ts                     # TypeScript declarations & collection models
├── main.tsx                     # Entry mountpoint
├── App.tsx                      # Root component initializing Auth & Routing
├── components/                  # Extracted layout parts
│   ├── Navbar.tsx               # Modern floating top navigation bar
│   ├── Footer.tsx               # Detailed metadata footer
│   └── Toast.tsx                # Elegant sliding success/error notifications
├── contexts/
│   └── AuthContext.tsx          # React Context wrapping user sessions, logins & signouts
├── firebase/
│   ├── firebaseConfig.ts        # Client SDK initializer with auto fallback checks
│   ├── auth.ts                  # Raw Authentication triggers (Real / Mock)
│   ├── firestore.ts             # CRUD definitions (Real / Mock)
│   └── mockStore.ts             # High-fidelity Local Storage simulation engine
├── layouts/
│   └── DashboardLayout.tsx      # Sidebar dashboard wrapper with responsive states & locks
├── pages/
│   ├── LandingPage.tsx          # Feature listings & Portal quick routes
│   ├── RegisterPage.tsx         # Detailed student registration with input validators
│   ├── StudentLogin.tsx         # Student authorization portal
│   ├── FacultyLogin.tsx         # Faculty authorization portal
│   ├── AdminLogin.tsx           # Administrator authorization portal
│   ├── StudentHome.tsx          # Milestone 2 placeholder for Student Exam Feed
│   ├── FacultyHome.tsx          # Milestone 2 placeholder for Exam Creation CRUD
│   ├── AdminHome.tsx            # Milestone 2 placeholder for System Controls
│   ├── UnauthorizedPage.tsx     # Clean guard indicator warning
│   └── NotFoundPage.tsx         # Custom 404 handler
├── routes/
│   ├── ProtectedRoute.tsx       # Auth gatekeeper
│   ├── RoleRoute.tsx            # Access gatekeeper restricted by UserRole
│   └── AppRoutes.tsx            # Central router
├── services/
│   ├── authService.ts           # Reusable Authentication service layer
│   └── firestoreService.ts      # Reusable Firestore service layer
└── utils/
    └── validation.ts            # Client-side input validation expressions
```

---

## ⚡ Setup & Installation

### 1. Environment Variable Configuration

Create a `.env` file at the project root matching `.env.example`:

```env
# Firebase Client Configuration (Vite-exposed)
VITE_FIREBASE_API_KEY="YOUR_API_KEY"
VITE_FIREBASE_AUTH_DOMAIN="YOUR_AUTH_DOMAIN"
VITE_FIREBASE_PROJECT_ID="YOUR_PROJECT_ID"
VITE_FIREBASE_STORAGE_BUCKET="YOUR_STORAGE_BUCKET"
VITE_FIREBASE_MESSAGING_SENDER_ID="YOUR_MESSAGING_SENDER_ID"
VITE_FIREBASE_APP_ID="YOUR_APP_ID"
```

*Note: If no variables are specified, the app automatically runs in its offline sandbox simulation mode so you can interact with the app immediately.*

### 2. Install Dependencies
Ensure you have Node.js installed, then execute:
```bash
npm install
```

### 3. Run Development Server
Boot the Vite server locally on port 3000:
```bash
npm run dev
```

### 4. Build Project
Compile the static build files for deployment:
```bash
npm run build
```

---

## 🔒 Firebase Security Rules

Deploy the included `firestore.rules` file to your Firebase console or deploy via CLI:

```bash
firebase deploy --only firestore:rules
```

These rules enforce:
- Authenticated users can only read/edit their own profiles.
- Only users with roles `Faculty` or `Admin` can configure or write questions, exams, results, and sessions.
- Students can only view their own exam sessions, submissions, and result score cards.

---

## 🔮 Future Milestones Roadmap

The codebase architecture has been meticulously organized to support seamless integrations of subsequent feature modules without breaking current builds:

- **Milestone 2**: Question Bank CRUD, Exam scheduling modules, and full administrator dashboards.
- **Milestone 3**: Examination workspace, countdown tickers, answer cache, and question selectors.
- **Milestone 4**: Webcam proctoring integration (multi-face, object identification, gaze tracking, full screen lock, tab-switching auditor).
- **Milestone 5**: Automated evaluators, result reporting generators, and statistical analytic grids.
