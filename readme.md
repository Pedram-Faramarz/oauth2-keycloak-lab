# OAuth 2.0 & OpenID Connect Lab with Keycloak

A complete implementation demonstrating OAuth 2.0 Authorization Code Flow and OpenID Connect (OIDC) integration using Keycloak as the Identity Provider (IdP) and a Node.js Express application as the client.

## 🎯 Project Overview

This project implements a custom user attribute (`discipline`) that flows through the entire OAuth/OIDC authentication process - from user registration to access token claims to application display.

## 🏗️ Architecture

```
┌──────────────┐         ┌──────────────┐         ┌──────────────┐
│              │   (1)   │              │   (2)   │              │
│    User      │────────▶│   Node.js    │────────▶│   Keycloak   │
│   Browser    │         │     App      │         │     IdP      │
│              │◀────────│  (port 3000) │◀────────│  (port 8080) │
└──────────────┘   (5)   └──────────────┘   (4)   └──────────────┘
                                │                        │
                                │         (3)            │
                                └────────────────────────┘
                                   Token Exchange

Flow:
(1) User clicks "Login"
(2) App redirects to Keycloak
(3) User authenticates & consents
(4) Keycloak returns authorization code
(5) App exchanges code for tokens, displays discipline claim
```

## 🚀 Features

- **Custom User Attribute**: `discipline` field added to user registration
- **Custom Client Scope**: `discipline` scope (optional, not default)
- **Protocol Mapper**: Maps user attribute to access token claim
- **Token Decoding**: Extracts and displays custom claims from JWT
- **Persistent Storage**: Docker volume for Keycloak data persistence

## 📋 Prerequisites

- Docker Desktop
- Node.js (v18+)
- npm

## 🛠️ Installation

### 1. Clone the Repository

```bash
git clone https://github.com/yourusername/oauth-lab.git
cd oauth-lab
```

### 2. Start Keycloak

```bash
docker-compose up -d
```

Wait 30 seconds, then access: `http://localhost:8080`

### 3. Configure Keycloak

Login to Admin Console (`admin`/`admin`) and configure:

1. **Create Realm**: `oauth-lab`
2. **Enable Registration**: Realm settings → Login → User registration: ON
3. **Create Client Scope**: `discipline` (Type: Optional)
4. **Create Mapper**: User Attribute mapper for `discipline`
5. **Create Client**: `oauth-lab-app` with redirect URI `http://localhost:3000/callback`
6. **Assign Scope**: Add `discipline` scope to client as Optional

### 4. Configure Application

```bash
cd app
npm install
```

Create `.env` file:

```env
KEYCLOAK_URL=http://localhost:8080
KEYCLOAK_REALM=oauth-lab
CLIENT_ID=oauth-lab-app
CLIENT_SECRET=your_client_secret_here
SESSION_SECRET=your-session-secret
PORT=3000
CALLBACK_URL=http://localhost:3000/callback
```

### 5. Run Application

```bash
npm start
```

Open: `http://localhost:3000`

## 📁 Project Structure

```
oauth-lab/
├── docker-compose.yml      # Keycloak container configuration
├── README.md               # This file
└── app/
    ├── server.js           # Express application with OIDC
    ├── package.json        # Dependencies
    └── .env                # Environment configuration
```

## 🔧 Configuration Details

### Keycloak Client Settings

| Setting | Value |
|---------|-------|
| Client ID | `oauth-lab-app` |
| Client Authentication | ON (Confidential) |
| Standard Flow | Enabled |
| Valid Redirect URIs | `http://localhost:3000/callback` |
| Web Origins | `http://localhost:3000` |

### Protocol Mapper Settings

| Setting | Value |
|---------|-------|
| Mapper Type | User Attribute |
| User Attribute | `discipline` |
| Token Claim Name | `discipline` |
| Add to access token | ON |
| Add to ID token | ON |

### Requested Scopes

```
openid profile email discipline
```

## 🧪 Testing

1. Open `http://localhost:3000`
2. Click "Login with Keycloak"
3. Click "Register" to create new user
4. Fill in all fields including **Discipline**
5. After registration, view profile page
6. Verify `discipline` appears in the decoded access token

## 📚 Technologies Used

- **Keycloak 23.0.7**: Open-source Identity and Access Management
- **Node.js**: JavaScript runtime
- **Express**: Web framework
- **Passport.js**: Authentication middleware
- **passport-openidconnect**: OIDC strategy for Passport
- **Docker**: Container platform

## 🔐 Security Considerations

- Client credentials stored in environment variables
- Session secrets should be strong random strings
- In production, use HTTPS and secure cookies
- Never expose client secrets in frontend code

## 📄 License

MIT License

## 👤 Author

Pedram Faramarz 

## 🙏 Acknowledgments

- Keycloak Documentation
- OAuth 2.0 RFC 6749
- OpenID Connect Core 1.0 Specification
