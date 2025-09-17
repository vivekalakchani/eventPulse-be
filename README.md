# 🎉 EventPulse Backend

This repository contains the backend implementation for the EventPulse project. It is built using Node.js, Express, and Mongodb, and it handles courses management with user permissions.

## 📚 Table of Contents

- [🎉 EventPulse Backend](#-eventpulse-backend)
  - [📚 Table of Contents](#-table-of-contents)
  - [🚀 Getting Started](#-getting-started)
    - [⚙️ Installation](#️-installation)
  - [🛠️ Usage](#️-usage)
    - [Running in Development](#running-in-development)
    - [Building for Production](#building-for-production)
  - [📡 API Endpoints](#-api-endpoints)
    - [course Endpoints](#course-endpoints)
    - [Register course Endpoints](#register-course-endpoints)
  - [📁 Project Structure](#-project-structure)
  - [🔧 Environment Variables](#-environment-variables)
  - [🤝 Contributing](#-contributing)
  - [📜 License](#-license)

## 🚀 Getting Started

Follow the instructions below to get the project up and running on your local machine.

###📋 Prerequisites
Ensure you have the following installed:

- 🌐 Node.js (v20.x or later)
- 📦 npm (v6.x or later) or Yarn (v1.x or later)
- 🗄️ Mongodb

### ⚙️ Installation

1. Clone the repository:

   ```bash
   git clone https://github.com/your-username/EventPulse-be.git
   cd EventPulse-be
   ```

2. Install the dependencies:

   ```bash
   npm install
   # or
   yarn install
   ```

3. Set up the environment variables:

   Create a `.env` file in the root directory and add the necessary environment variables as shown in the [Environment Variables](#environment-variables) section.

4. Start the development server:

   ```bash
   npm run dev
   # or
   yarn dev
   ```

## 🛠️ Usage

### Running in Development

To run the project in development mode with hot reloading:

```bash
npm run dev
# or
yarn dev
```

### Building for Production

To build the project for production:

```bash
npm run build
# or
yarn build
```

To start the production server:

```bash
npm start
# or
yarn start
```

## 📡 API Endpoints

### course Endpoints

- **Create course**

  ```http
  POST /courses
  ```

- **Get courses**

  ```http
  GET /courses
  ```

- **Update course**

  ```http
  PUT /courses/:courseId
  ```

- **Delete course**

  ```http
  DELETE /courses/:courseId
  ```

### Register course Endpoints

- **Create Register course**

  ```http
  POST /registercourses/:courseId
  ```

- **Get Register course**

  ```http
  GET /registercourses
  ```

- **Delete Register course**

  ```http
  DELETE /registercourses/:courseId
  ```

## 📁 Project Structure

```plaintext
EventPulse-be/

EventPulse-be/
├── src/
│   ├── api/
│   │   ├── router.js
│   │   ├── common/
│   │   │   ├── auth/
│   │   │   ├── config/
│   │   │   └── utils/
│   │   └── v1/
│   │       ├── course/
│   │       └── registercourse/
│   ├── OpenApi.yml
│   ├── app.ts
│   └── server.ts
├── .env
├── resources/
├── package.json
└── README.md


```

## 🔧 Environment Variables

The project uses the following environment variables:

```plaintext
#AWS
REGION =xxx
CLIENT_ID=xxx
USERPOOL_ID=xxx
ACCESSKEY_ID=xxx
SECRETACCESSKEY=xxx
S3_BUCKET_NAME=xxx
URL_ONE=xxx
URL_TWO=xxx

#local
FRONTEND_DOMAIN=xxx
JWT_SECRET=xxxxxx
NODE_ENV=xx
PORT=3001
MONGODB_URL=xxx

```

Ensure these are set in your `.env` file before starting the project.

## 🤝 Contributing

If you'd like to contribute, please fork the repository and use a feature branch. Pull requests are warmly welcome.

1. Fork the project
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a pull request

## 📜 License

This project is licensed under the MIT License. See the [LICENSE](LICENSE) file for details.
