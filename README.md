# AI-Based Hyperlocal Scheme Recommendation System for Farmers

A full-stack, AI-powered hyperlocal scheme recommendation engine for farmers. The system fetches real scheme data from India.gov APIs, stores it in PostgreSQL via Supabase, and uses TF-IDF and Cosine Similarity in a Python FastAPI microservice to rank and recommend relevant schemes based on the farmer's profile (location, crop, land size, and income).

---

## 🏗️ Architecture

The system uses a modernized microservice architecture:
- **Frontend**: React + Vite + Tailwind CSS (Vercel deployment ready)
- **Primary Backend**: Node.js + Express.js (Render deployment ready)
- **Database**: PostgreSQL (Supabase)
- **AI Service**: Python + FastAPI + scikit-learn (Render deployment ready)

```text
React Frontend 
      ↓ (REST API)
Node.js (Express) ↔ PostgreSQL (Supabase)
      ↓ (REST API)
Python FastAPI (TF-IDF + Cosine Similarity)
```

---

## 🛠️ Technology Stack

- **Frontend**: React, Vite, Tailwind CSS v4, Lucide React, Recharts, Axios
- **Backend**: Node.js, Express, `@supabase/supabase-js`, csv-parser
- **AI Service**: Python 3.10+, FastAPI, Uvicorn, scikit-learn, pandas, numpy
- **Database**: PostgreSQL (hosted on Supabase)

---

## 🚀 Local Setup Instructions

### 1. Database Setup (Supabase)

1. Create a free account at [Supabase](https://supabase.com/).
2. Create a new project.
3. Go to the **SQL Editor** in your Supabase dashboard.
4. Copy the contents of `backend/schema.sql` and run it to create the tables.
5. Go to Project Settings -> API and copy your **Project URL** and **anon public key**.

### 2. Node Backend Startup

1. Navigate to the backend directory:
   ```bash
   cd backend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Configure environment variables. Create a `.env` file in the `backend/` directory (see `.env.example`):
   ```env
   PORT=5000
   SUPABASE_URL=your-supabase-url
   SUPABASE_KEY=your-supabase-anon-key
   AI_SERVICE_URL=http://localhost:8000
   FRONTEND_URL=http://localhost:5173
   ```
4. Start the server:
   ```bash
   node server.js
   ```

*(Optional)* If you want to import data from your old CSV file to PostgreSQL, run:
```bash
node import-csv.js
```

### 3. AI Service Startup (FastAPI)

1. Open a new terminal and navigate to the AI service directory:
   ```bash
   cd ai-service
   ```
2. Create a virtual environment and install dependencies:
   ```bash
   python3 -m venv venv
   source venv/bin/activate  # On Windows: venv\Scripts\activate
   pip install -r requirements.txt
   ```
3. Start the FastAPI server:
   ```bash
   python main.py
   ```
   *(The AI service will run on `http://localhost:8000`)*

### 4. Frontend Startup

1. Open a new terminal and navigate to the frontend directory:
   ```bash
   cd frontend
   ```
2. Configure environment variables. Create a `.env` file:
   ```env
   VITE_API_URL=http://localhost:5000/api
   ```
3. Install dependencies and run:
   ```bash
   npm install
   npm run dev
   ```

---

## 🔄 Data Synchronization

To populate the database with real schemes:
1. Open the frontend in your browser.
2. Go to the **Admin Dashboard**.
3. Click **"Sync Data from Portal"**.
4. The Node.js backend will scrape the `india.gov.in` API, deduplicate the records using their slug, and upsert them into your Supabase PostgreSQL database.

---

## 🧠 Recommendation Algorithm Explanation

The system uses a **content-based recommendation approach**. 

1. **Pre-Filtering**: The AI engine first checks structured data (like State eligibility) to instantly exclude schemes that definitively do not apply to the farmer (e.g., hiding a Gujarat-only scheme from a Karnataka farmer).
2. **Text Normalization**: Scheme metadata (Title, Description, Tags, Category) and Farmer Profile information (Crop, Land Size, Category, Income) are flattened into normalized text strings. Key fields like scheme titles and tags are synthetically repeated to give them higher weight.
3. **TF-IDF Vectorization**: The texts are transformed using `TfidfVectorizer` (Scikit-Learn). This assigns higher numerical weights to rare, important words (like "Sugarcane") and lower weights to common words (like "The", "And").
4. **Cosine Similarity**: The mathematical angle (similarity) between the farmer's TF-IDF vector and every eligible scheme vector is calculated. 
5. **Ranking**: The highest-scoring schemes are returned to the user as a percentage-based **Relevance Score**.

---

## ☁️ Deployment Instructions

- **Frontend**: Connect your GitHub repo to **Vercel**. Set `VITE_API_URL` to your live Node.js URL.
- **Node Backend**: Connect to **Render** as a Web Service. Set the Build Command to `npm install` and Start Command to `node server.js`. Add your Supabase credentials to the Environment Variables.
- **AI Service**: Connect to **Render** as a Web Service. Set the Build Command to `pip install -r requirements.txt` and Start Command to `uvicorn main:app --host 0.0.0.0 --port $PORT`.
