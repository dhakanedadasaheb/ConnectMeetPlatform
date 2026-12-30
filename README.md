# ConnectMeet – Smart Video Conferencing & Collaboration Platform

ConnectMeet is a modern, free-to-use video conferencing and online collaboration platform designed to make virtual meetings simple, secure, and productive. It provides real-time communication, AI-powered meeting assistance, and collaboration tools for individuals, teams, colleges, and organizations.

Unlike traditional video conferencing platforms, ConnectMeet aims to provide organization-specific meeting access, allowing approved members, students, and employees to participate in their respective organization's meetings.

## Key Features

### Video Conferencing
- Create and join video meetings.
- Real-time audio and video communication.
- Screen sharing.
- Participant management.
- Meeting controls and permissions.
- Unique meeting IDs.

### Real-Time Collaboration
- Live meeting chat.
- Shared whiteboard.
- Presentation sharing.
- Raise hand and reactions.
- Polls and interactive meeting tools.
- Meeting notes.

### AI-Powered Features
- ConnectMeet AI assistant.
- AI-generated meeting summaries.
- Meeting transcription.
- Transcript translation.
- Intelligent meeting assistance.

### Recording & Meeting Management
- Meeting recording.
- Screen recording support.
- Recording management and playback.
- Meeting history and notes.

### Organization Management
- Organization registration and approval.
- Super Admin dashboard.
- Organization Admin dashboard.
- Organization member management.
- Member approval and access control.
- Organization-specific meetings.

## Technology Stack

### Frontend
- React.js
- JavaScript
- Tailwind CSS
- Bootstrap
- Vite
- Clerk Authentication
- WebRTC
- WebSocket

### Backend
- Java
- Spring Boot
- Spring Security
- REST APIs
- WebSocket
- Maven
- JWT Authentication

### Database
- PostgreSQL (Neon)

### AI Integration
- Google Gemini API

### Development Tools
- Git & GitHub
- Postman
- Eclipse IDE
- VS Code
- Docker

## Project Structure

```text
ConnectMeetPlatform/
│
├── frontend/
│   ├── public/
│   ├── src/
│   ├── package.json
│   └── vite.config.js
│
├── backend/
│   ├── src/
│   ├── pom.xml
│   └── mvnw
│
├── .gitignore
└── README.md
```

## Getting Started

### Prerequisites

Make sure you have installed:

- Node.js and npm
- Java 21 or later
- Maven
- PostgreSQL database
- Git

### 1. Clone the Repository

```bash
git clone https://github.com/dhakanedadasaheb/ConnectMeetPlatform.git
```

```bash
cd ConnectMeetPlatform
```

### 2. Frontend Setup

```bash
cd frontend
npm install
```

Configure the frontend environment variables in `.env`:

```env
VITE_API_URL=http://localhost:8080/api
VITE_WS_URL=ws://localhost:8080/ws
```

Add the required Clerk configuration according to your application setup.

Start the frontend:

```bash
npm run dev
```

### 3. Backend Setup

Open another terminal:

```bash
cd backend
```

Configure your database credentials, Clerk authentication settings, and Gemini API key using environment variables or local configuration.

Start the Spring Boot application:

```bash
mvn spring-boot:run
```

### 4. Access the Application

Frontend: http://localhost:5173

Backend: http://localhost:8080

## Application Architecture

```text
             Users
               |
               v
        React Frontend
               |
       REST API / WebSocket
               |
               v
       Spring Boot Backend
          /     |      \
         /      |       \
   PostgreSQL  WebRTC   Gemini AI
```

## Project Goals

- Provide free and accessible video conferencing.
- Enable seamless real-time collaboration.
- Integrate AI into online meetings.
- Provide secure organization-specific meeting access.
- Support colleges, educational institutions, teams, and businesses.

## Future Enhancements

- Advanced meeting analytics.
- Improved AI-powered meeting insights.
- Cloud-based recording storage.
- Mobile application.
- Enhanced organization management.
- Advanced meeting scheduling and integrations.

## Developer

**Dadasaheb Ashruba Dhakane**

Computer Engineering Student | Full Stack Developer

- LinkedIn: https://www.linkedin.com/in/dadasaheb-dhakane/
- GitHub: https://github.com/dhakanedadasaheb

## License

This project is developed for educational and development purposes.

---

**ConnectMeet – Connect, Collaborate, and Communicate Without Limits.**
