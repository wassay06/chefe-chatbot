# Recipe Chatbot AI

A modern, AI-powered recipe chatbot application that allows users to ask for recipes, upload images to get recipes, and get seasonal cooking suggestions. The application features a clean, ChatGPT-like interface with smooth animations and secure user authentication.

## 🌟 Features

- **AI Recipe Generation**: Ask for recipes based on ingredients, meal types, or dietary preferences.
- **Image Recognition**: Upload an image of a dish or ingredients to get a matching recipe.
- **Seasonal Suggestions**: Get customized recipes based on the current month and region.
- **Secure Authentication**: User signup and login system securely backed by MongoDB.
- **Modern UI/UX**: Built with React, Vite, Tailwind CSS, and GSAP for smooth animations.
- **Session Management**: Chat histories are saved and accessible across sessions.

## 🛠️ Tech Stack

- **Frontend**: React, Vite, Tailwind CSS, GSAP, Framer Motion
- **Backend**: Python, Flask, LangChain, OpenAI, FAISS
- **Database**: MongoDB Atlas

## 📂 Project Structure

This project follows a Monorepo structure:
- `/frontend`: Contains the React application.
- `/backend`: Contains the Python Flask API, vector database logic, and AI integrations.

---

## 🚀 Getting Started

### Prerequisites
- Node.js (v16 or higher)
- Python (v3.9 or higher)
- MongoDB Atlas Account
- OpenAI API Key

### 1. Backend Setup

Open a terminal and navigate to the backend folder:

```bash
cd backend
```

Create a virtual environment and activate it:
```bash
# Windows
python -m venv venv
venv\Scripts\activate

# Mac/Linux
python3 -m venv venv
source venv/bin/activate
```

Install the required dependencies:
```bash
pip install -r requirements.txt
```

**Environment Variables:**
Create a `.env` file in the `backend/` directory and add the following:
```env
OPENAI_API_KEY=your_openai_api_key_here
MONGODB_URI=your_mongodb_connection_string_here
```

**Run the Backend Server:**
```bash
python app.py
```
The backend will run on `http://127.0.0.1:5000`

### 2. Frontend Setup

Open a **new** terminal and navigate to the frontend folder:

```bash
cd frontend
```

Install Node.js dependencies:
```bash
npm install
```

**Run the Frontend Development Server:**
```bash
npm run dev
```
The frontend will run on the local URL provided by Vite (usually `http://localhost:5173`).

---

## 📝 Usage

1. Open the frontend URL in your browser.
2. Sign up for a new account or log in if you already have one.
3. Start chatting with the AI Chef! You can type queries like "Give me a healthy breakfast recipe" or upload an image of food.

## 🔒 Security

- All API keys and Database URIs are stored in `.env` and are strictly ignored by `.gitignore`.
- Passwords are encrypted before being stored in the database.

