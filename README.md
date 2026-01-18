# XGen11 Backend Node

Backend API server built with Node.js, TypeScript, Express, and Prisma.

## 🚀 Tech Stack

- **Runtime**: Node.js
- **Language**: TypeScript
- **Framework**: Express.js
- **Database ORM**: Prisma
- **Authentication**: JWT (JSON Web Tokens)
- **API Documentation**: Swagger/OpenAPI
- **Validation**: Zod
- **Security**: Helmet, CORS, CSRF protection

## 📋 Prerequisites

- Node.js (v18 or higher)
- npm or yarn
- Database (PostgreSQL/MySQL/SQLite - based on your Prisma configuration)

## 🛠️ Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd backend-node
```

2. Install dependencies:
```bash
npm install
```

3. Set up environment variables:
```bash
cp .env.example .env
```

Edit `.env` with your configuration:
```env
DATABASE_URL="your-database-connection-string"
JWT_SECRET="your-jwt-secret"
JWT_REFRESH_SECRET="your-jwt-refresh-secret"
PORT=3000
NODE_ENV=development
```

4. Set up the database:
```bash
npm run prisma:generate
npm run prisma:migrate
```

## 🏃‍♂️ Running the Application

### Development mode
```bash
npm run dev
```

### Production mode
```bash
npm run build
npm start
```

### Prisma Studio (Database GUI)
```bash
npm run prisma:studio
```

## 📚 API Documentation

Once the server is running, access the Swagger documentation at:
```
http://localhost:3000/api-docs
```

## 📁 Project Structure

```
backend-node/
├── prisma/
│   ├── migrations/       # Database migrations
│   └── schema.prisma     # Database schema
├── src/
│   ├── app.ts           # Express app configuration
│   ├── server.ts        # Server entry point
│   ├── routes.ts        # Main routes file
│   ├── config/          # Configuration files
│   │   ├── cors.ts
│   │   ├── env.ts
│   │   ├── jwt.ts
│   │   └── swagger.ts
│   ├── infrastructure/  # Infrastructure layer
│   │   ├── db/         # Database connection
│   │   ├── email/      # Email services
│   │   ├── redis/      # Redis connection
│   │   ├── telegram/   # Telegram integration
│   │   └── whatsapp/   # WhatsApp integration
│   ├── modules/        # Feature modules
│   │   ├── admin/
│   │   ├── agents/
│   │   ├── auth/       # Authentication & authorization
│   │   ├── credits/
│   │   ├── messaging/
│   │   ├── triggers/
│   │   └── workflows/
│   └── shared/         # Shared utilities
│       ├── auth/       # Auth middleware
│       ├── errors/     # Error handling
│       ├── middlewares/ # Express middlewares
│       ├── types/      # TypeScript types
│       └── validation/ # Validation utilities
├── swagger/
│   └── schema.yml      # OpenAPI/Swagger schema
├── tests/              # Test files
├── Dockerfile          # Docker configuration
├── tsconfig.json       # TypeScript configuration
└── package.json        # Project dependencies
```

## 🔐 Authentication

The API uses JWT-based authentication with the following features:

- User registration and login
- Email verification
- Password reset
- Social authentication
- Refresh token mechanism
- Role-based access control (Admin/User)

### Protected Routes

Use the following middleware to protect routes:
- `requireAuth` - Requires authenticated user
- `requireAdmin` - Requires admin role

## 🔧 Available Scripts

| Script | Description |
|--------|-------------|
| `npm run dev` | Start development server with hot reload |
| `npm run build` | Build TypeScript to JavaScript |
| `npm start` | Start production server |
| `npm run prisma:generate` | Generate Prisma Client |
| `npm run prisma:migrate` | Run database migrations |
| `npm run prisma:studio` | Open Prisma Studio |

## 🐳 Docker

Build and run with Docker:

```bash
docker build -t xgen11-backend .
docker run -p 3000:3000 xgen11-backend
```

## 🔒 Security Features

- **Helmet**: Security headers
- **CORS**: Cross-Origin Resource Sharing configuration
- **CSRF**: Cross-Site Request Forgery protection
- **Rate Limiting**: API rate limiting
- **JWT**: Secure token-based authentication
- **Password Hashing**: bcrypt for password encryption

## 📝 Environment Variables

| Variable | Description | Required |
|----------|-------------|----------|
| `DATABASE_URL` | Database connection string | Yes |
| `JWT_SECRET` | JWT access token secret | Yes |
| `JWT_REFRESH_SECRET` | JWT refresh token secret | Yes |
| `PORT` | Server port (default: 3000) | No |
| `NODE_ENV` | Environment (development/production) | No |

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add some amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📄 License

This project is private and proprietary.

## 👥 Support

For support and questions, please contact the development team.
