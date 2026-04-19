# 🎓 VIT Faculty Finder

A full-stack web application for managing faculty schedules, campus navigation, and student-faculty interaction at Vishwakarma Institute of Technology (VIT), Pune.

[![Python](https://img.shields.io/badge/Python-3.11-blue.svg)](https://www.python.org/)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.111-green.svg)](https://fastapi.tiangolo.com/)
[![License](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

## 🌟 Features

### For Students (Public Access)
- 📋 **Faculty Directory** - Browse all faculty members with search and filters
- 📅 **Real-time Schedules** - View faculty timetables and availability
- 🗺️ **Interactive Campus Map** - Navigate to faculty cabins with building selection
- 🔍 **Smart Search** - Find faculty by name, department, or subject
- 🤖 **AI Chat Assistant** - Ask questions about faculty and schedules
- 🔴 **Live Status** - See which faculty are currently in class

### For Faculty (After Login)
- ✏️ **Profile Management** - Update personal information and contact details
- 📆 **Schedule Editor** - Manage weekly timetables with drag-and-drop
- 📸 **OCR Scanner** - Upload timetable images for automatic parsing
- 🔐 **Secure Authentication** - JWT-based login system
- 📧 **Email Password Reset** - Secure password recovery via email
- 🔄 **Auto-save** - Changes saved automatically

## 🚀 Live Demo

- **Frontend:** [https://vit-faculty-finder.onrender.com](https://vit-faculty-finder.onrender.com)
- **API Docs:** [https://vit-faculty-finder-api.onrender.com/docs](https://vit-faculty-finder-api.onrender.com/docs)

### Demo Credentials
```
Email: sampada.dravid@vit.edu
Password: svd123
```

## 🛠️ Tech Stack

### Backend
- **Framework:** FastAPI (Python 3.11)
- **Database:** SQLite (dev) / PostgreSQL (production)
- **ORM:** SQLAlchemy 2.0
- **Authentication:** JWT (python-jose)
- **Password Hashing:** bcrypt (passlib)
- **Email:** SMTP (Gmail/SendGrid)
- **API Docs:** Swagger UI / ReDoc

### Frontend
- **Core:** Vanilla JavaScript (ES6+)
- **Styling:** Custom CSS with CSS Variables
- **Icons:** Unicode Emojis
- **OCR:** Tesseract.js
- **HTTP:** Fetch API

### DevOps
- **Hosting:** Render.com
- **Database:** PostgreSQL (Render)
- **Version Control:** Git/GitHub
- **CI/CD:** Auto-deploy on push

## 📦 Installation

### Prerequisites
- Python 3.11+
- Git

### Local Development Setup

1. **Clone the repository:**
   ```bash
   git clone https://github.com/YOUR_USERNAME/vit-faculty-finder.git
   cd vit-faculty-finder
   ```

2. **Set up backend:**
   ```bash
   cd backend
   pip install -r requirements.txt
   cp .env.example .env
   # Edit .env with your configuration
   ```

3. **Start backend server:**
   ```bash
   python -m uvicorn app.main:app --reload --port 8000
   ```

4. **Start frontend server (new terminal):**
   ```bash
   cd ..
   python -m http.server 8080
   ```

5. **Open browser:**
   ```
   http://localhost:8080
   ```

## 🌐 Deployment

See [RENDER-DEPLOYMENT-GUIDE.md](RENDER-DEPLOYMENT-GUIDE.md) for detailed deployment instructions.

### Quick Deploy to Render

1. Push code to GitHub
2. Connect repository to Render
3. Configure environment variables
4. Deploy!

**Estimated time:** 15-20 minutes

## 📁 Project Structure

```
vit-faculty-finder/
├── backend/                    # FastAPI backend
│   ├── app/
│   │   ├── api/               # API endpoints
│   │   │   ├── auth.py        # Authentication
│   │   │   ├── faculty.py     # Faculty CRUD
│   │   │   └── students.py    # Student operations
│   │   ├── main.py            # FastAPI app
│   │   ├── models.py          # Database models
│   │   ├── schemas.py         # Pydantic schemas
│   │   ├── database.py        # Database connection
│   │   ├── auth.py            # JWT utilities
│   │   ├── email_utils.py     # Email sending
│   │   └── config.py          # Configuration
│   ├── requirements.txt       # Python dependencies
│   ├── .env.example           # Environment template
│   └── Procfile               # Render config
│
├── frontend_dist/             # Production frontend
│   ├── index.html             # Main HTML
│   ├── app.js                 # JavaScript logic
│   ├── data.js                # Campus data
│   ├── style.css              # Styles
│   ├── chat.js                # AI chat
│   ├── ocr.js                 # OCR scanner
│   └── vit-logo.svg           # VIT logo
│
├── .gitignore                 # Git ignore rules
├── README.md                  # This file
└── RENDER-DEPLOYMENT-GUIDE.md # Deployment guide
```

## 🔐 Environment Variables

### Required (Backend)
```env
DATABASE_URL=sqlite:///./vit_campus.db
JWT_SECRET=your-secret-key
CORS_ORIGINS=http://localhost:8080
FRONTEND_URL=http://localhost:8080
```

### Optional (Email)
```env
SMTP_USER=your-email@gmail.com
SMTP_PASSWORD=your-app-password
```

See `.env.example` for complete list.

## 🧪 Testing

### Test Backend API
```bash
# Visit API documentation
http://localhost:8000/docs

# Test faculty endpoint
curl http://localhost:8000/api/faculty?campus=Kondhwa
```

### Test Frontend
```bash
# Open in browser
http://localhost:8080

# Test features:
# - Browse faculty directory
# - View campus map
# - Login with demo account
# - Test password reset
```

## 📊 Database Schema

### Users Table
- id, email, password (hashed), role, campus, is_active

### Faculty Table
- id, user_id, code, emp_id, name, department, subject
- building, floor, cabin, phone, email, avatar, campus

### Slots Table
- id, faculty_id, day, time, room, subject, type

## 🔒 Security Features

- ✅ JWT token authentication
- ✅ Password hashing with bcrypt
- ✅ Email validation (@vit.edu only)
- ✅ CORS protection
- ✅ SQL injection prevention (SQLAlchemy ORM)
- ✅ XSS protection
- ✅ Secure password reset with expiring tokens

## 🎨 UI/UX Features

- 🌙 Dark theme with indigo accents
- 📱 Fully responsive design
- ⚡ Fast page loads
- 🎭 Smooth animations
- 🔔 Toast notifications
- 🎯 Intuitive navigation
- ♿ Accessibility-friendly

## 📈 Performance

- **Backend Response Time:** 20-100ms
- **Frontend Load Time:** < 2 seconds
- **Database Queries:** Optimized with indexes
- **Caching:** Browser caching enabled
- **CDN:** Static assets cached

## 🤝 Contributing

Contributions are welcome! Please follow these steps:

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## 📝 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 👥 Authors

- **Your Name** - *Initial work* - [YourGitHub](https://github.com/YOUR_USERNAME)

## 🙏 Acknowledgments

- VIT Pune for the inspiration
- FastAPI for the amazing framework
- Render.com for free hosting
- All contributors and testers

## 📞 Support

For support, email your-email@example.com or open an issue on GitHub.

## 🗺️ Roadmap

### Version 1.0 (Current)
- [x] Faculty directory
- [x] Campus map
- [x] Authentication system
- [x] Password reset
- [x] Schedule management
- [x] OCR scanner

### Version 2.0 (Planned)
- [ ] Student accounts
- [ ] Appointment booking
- [ ] Email notifications
- [ ] Mobile app (React Native)
- [ ] Analytics dashboard
- [ ] Multi-campus support

## 📸 Screenshots

### Homepage
![Homepage](screenshots/homepage.png)

### Faculty Directory
![Faculty Directory](screenshots/faculty-directory.png)

### Campus Map
![Campus Map](screenshots/campus-map.png)

### Schedule Editor
![Schedule Editor](screenshots/schedule-editor.png)

---

**Made with ❤️ for VIT Pune**

**Star ⭐ this repo if you find it helpful!**
