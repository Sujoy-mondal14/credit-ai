# CyberKnot (CreditIntel AI) - Institutional Risk Synthesis Platform

**Live Demo:** [https://credit-ai-jade.vercel.app/](https://credit-ai-jade.vercel.app/)

CyberKnot is an AI-powered institutional risk synthesis platform designed to analyze financial documents, extract key insights, calculate risk metrics, and generate comprehensive Credit Appraisal Memos (CAM). It includes a robust Next.js frontend and an Express/Node.js backend integrated with modern AI and vector database solutions.

## Architecture

The project is structured as a monorepo with separate `frontend` and `backend` directories.

- **Frontend**: Next.js (App Router), React, Tailwind CSS, Recharts for visual analytics, and Lucide React for iconography.
- **Backend**: Node.js, Express, Prisma (ORM), PostgreSQL, Google Generative AI (Gemini), Pinecone (Vector Database), and Cloudinary (File Storage).

## Features

- **User Authentication**: Secure JWT-based authentication process.
- **Document Upload & Processing**: Support for uploading and processing various financial documents (PDF, DOCX).
- **Risk Analysis**: AI-driven analysis of document content to calculate institutional risk metrics.
- **CAM Generation**: Automated generation of Credit Appraisal Memos in PDF format.
- **Intelligent Chatbot**: AI assistant powered by Pinecone vector search and Gemini to answer queries based on uploaded documents.
- **Interactive Dashboard**: Modern UI with charts and data visualization for easy risk monitoring.

## Getting Started

### Prerequisites

- Node.js (v18 or higher recommended)
- PostgreSQL database
- API Keys for:
  - Google Generative AI (Gemini)
  - Pinecone
  - Cloudinary

### Installation

1. Clone the repository:
   ```bash
   git clone <repository-url>
   cd creditintel-ai_updated
   ```

2. Setup Backend:
   ```bash
   cd backend
   npm install
   ```
   - Create a `.env` file in the `backend` directory with the necessary environment variables (Database URL, JWT Secret, API Keys).
   - Initialize the database:
     ```bash
     npm run db:generate
     npm run db:push
     # Optionally run seed script
     ```

3. Setup Frontend:
   ```bash
   cd ../frontend
   npm install
   ```
   - Create a `.env` file in the `frontend` directory with your backend API URL and other necessary variables.

### Running the Application

1. Start the backend server:
   ```bash
   cd backend
   npm run dev
   ```

2. Start the frontend development server:
   ```bash
   cd frontend
   npm run dev
   ```

The frontend will be accessible at `http://localhost:3000` and the backend strictly runs on the designated port (default 5000 or as specified in `.env`).

## Technologies Used

### Frontend
- Next.js (v16.1)
- React (v19.2)
- Tailwind CSS (v4)
- Recharts
- Axios
- React Markdown

### Backend
- Node.js & Express
- Prisma ORM
- Google Generative AI (@google/generative-ai)
- Pinecone (@pinecone-database/pinecone)
- Cloudinary & Multer
- JSON Web Tokens (JWT) & bcryptjs
- PDFKit & pdf-parse

## Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add some amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request
