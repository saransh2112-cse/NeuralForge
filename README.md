# 🚀 Neural Forge — AI-Driven Resume Automation

Neural Forge is a professional-grade resume tailoring agent that leverages **GPT-4o** to transform your base LaTeX resume into a high-impact, ATS-optimized version tailored to specific job descriptions.

![Banner](logo.png)

## ✨ Features

- **🎯 Precision Tailoring**: Automatically aligns your experience with JD keywords and requirements.
- **📊 ATS Scoring**: Real-time scoring and heatmap analysis of your resume's performance.
- **📄 One-Page Enforcement**: Ensures your LaTeX output stays within a single page.
- **📑 Integrated Suite**: Generates matching Cover Letters and LinkedIn Headlines.
- **🧠 Interview Prep**: Creates 10 customized technical and behavioral questions based on the role.
- **🔄 Overleaf Integration**: One-click export to Overleaf for final PDF generation.
- **📜 Application Log**: Tracks your historical applications and improvement metrics.

---

## 🛠️ Tech Stack

- **Frontend**: React (Vite), Vanilla CSS (Premium Mesh Gradients)
- **Backend**: FastAPI (Python), SSE Streaming
- **AI**: OpenAI GPT-4o / gpt-4-turbo
- **Infrastructure**: Docker, SQLite (Local), Render (Deployment)

---

## 🚀 Quick Start

### 1. Local Development

**Backend:**
```bash
cd backend
pip install -r requirements_backend.txt
# Create a .env with your OPENAI_API_KEY
python main.py
```

**Frontend:**
```bash
cd frontend
npm install
npm run dev
```

### 2. Docker (Production)
```bash
docker build -t resumeforge .
docker run -p 8000:8000 -e OPENAI_API_KEY="your_key" resumeforge
```

---

## 🌐 Deployment (Render Free Tier)

This project is optimized for **Render**'s free tier using a unified Docker build.

1. **Push** this repository to GitHub.
2. **Create** a new "Web Service" on Render.
3. **Connect** your repo and select the **Docker** runtime.
4. **Add** `OPENAI_API_KEY` to the Environment Variables.
5. **Launch!**

> [!NOTE]
> The free tier spins down after inactivity. The first request may take ~30 seconds to warm up.

---

## 📂 Project Structure

- `backend/`: FastAPI server and AI agent logic.
- `frontend/`: React source code and design system.
- `resume_agent.md`: The "brain" — core AI instructions for resume tailoring.
- `latex_code_original.txt`: Your base resume template.
- `Dockerfile`: Multi-stage build configuration.

---

## 🤝 Contributing

Neural Forge was built for high-stakes career optimization. Feel free to fork and enhance the agent instructions or design system!

---

*Built with ❤️ for Saransh and the developer community.*
