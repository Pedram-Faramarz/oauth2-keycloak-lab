require('dotenv').config();
const express = require('express');
const session = require('express-session');
const passport = require('passport');
const OpenIDConnectStrategy = require('passport-openidconnect');

const app = express();

// View engine setup
app.set('view engine', 'ejs');
app.set('views', './views');
app.use(express.static('public'));

// Session configuration
app.use(session({
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: { secure: false } // Set to true in production with HTTPS
}));

// Passport initialization
app.use(passport.initialize());
app.use(passport.session());

// Keycloak OIDC Configuration
const keycloakConfig = {
    issuer: `${process.env.KEYCLOAK_URL}/realms/${process.env.KEYCLOAK_REALM}`,
    authorizationURL: `${process.env.KEYCLOAK_URL}/realms/${process.env.KEYCLOAK_REALM}/protocol/openid-connect/auth`,
    tokenURL: `${process.env.KEYCLOAK_URL}/realms/${process.env.KEYCLOAK_REALM}/protocol/openid-connect/token`,
    userInfoURL: `${process.env.KEYCLOAK_URL}/realms/${process.env.KEYCLOAK_REALM}/protocol/openid-connect/userinfo`,
    clientID: process.env.CLIENT_ID,
    clientSecret: process.env.CLIENT_SECRET,
    callbackURL: process.env.CALLBACK_URL,
    // IMPORTANT: Request 'openid' and 'discipline' scopes
    scope: ['openid', 'profile', 'email', 'discipline']
};

// Passport OpenID Connect Strategy
passport.use('oidc', new OpenIDConnectStrategy(keycloakConfig,
    (issuer, profile, context, idToken, accessToken, refreshToken, params, done) => {
        // Decode the access token to get claims
        const tokenParts = accessToken.split('.');
        let tokenPayload = {};
        
        if (tokenParts.length === 3) {
            try {
                tokenPayload = JSON.parse(Buffer.from(tokenParts[1], 'base64').toString('utf8'));
            } catch (e) {
                console.error('Error decoding token:', e);
            }
        }

        // Create user object with discipline from access token
        const user = {
            id: profile.id,
            displayName: profile.displayName,
            username: profile.username || tokenPayload.preferred_username,
            email: profile.emails ? profile.emails[0].value : tokenPayload.email,
            discipline: tokenPayload.discipline, // Get discipline from access token
            accessToken: accessToken,
            idToken: idToken,
            tokenPayload: tokenPayload

        };
        console.log('Authenticated user:', user.discipline);

        return done(null, user);
    }
));

// Serialize user for session
passport.serializeUser((user, done) => {
    done(null, user);
});

passport.deserializeUser((user, done) => {
    done(null, user);
});

// Middleware to check authentication
const ensureAuthenticated = (req, res, next) => {
    if (req.isAuthenticated()) {
        return next();
    }
    res.redirect('/');
};

// Routes

// Home page
app.get('/', (req, res) => {
    res.send(`
        <!DOCTYPE html>
        <html lang="en">
        <head>
            <meta charset="UTF-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title>OAuth 2.0 Lab - Home</title>
            <style>
                * { margin: 0; padding: 0; box-sizing: border-box; }
                body {
                    font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
                    background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
                    min-height: 100vh;
                    display: flex;
                    justify-content: center;
                    align-items: center;
                }
                .container {
                    background: white;
                    padding: 3rem;
                    border-radius: 20px;
                    box-shadow: 0 20px 60px rgba(0,0,0,0.3);
                    text-align: center;
                    max-width: 500px;
                }
                h1 { color: #333; margin-bottom: 1rem; }
                p { color: #666; margin-bottom: 2rem; line-height: 1.6; }
                .login-btn {
                    display: inline-block;
                    padding: 15px 40px;
                    background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
                    color: white;
                    text-decoration: none;
                    border-radius: 30px;
                    font-size: 1.1rem;
                    font-weight: 600;
                    transition: transform 0.3s, box-shadow 0.3s;
                }
                .login-btn:hover {
                    transform: translateY(-3px);
                    box-shadow: 0 10px 30px rgba(102, 126, 234, 0.4);
                }
                .info { 
                    margin-top: 2rem; 
                    padding: 1rem;
                    background: #f8f9fa;
                    border-radius: 10px;
                    font-size: 0.9rem;
                    color: #888;
                }
            </style>
        </head>
        <body>
            <div class="container">
                <h1>🔐 OAuth 2.0 Lab</h1>
                <p>Welcome to the OAuth 2.0 & OpenID Connect integration lab. 
                   Click the button below to authenticate with Keycloak and see your 
                   custom "discipline" attribute from the access token.</p>
                <a href="/login" class="login-btn">Login with Keycloak</a>
                <div class="info">
                    <strong>Requested Scopes:</strong> openid, profile, email, discipline
                </div>
            </div>
        </body>
        </html>
    `);
});

// Login route - initiates OIDC flow with discipline scope
app.get('/login', passport.authenticate('oidc'));

// Callback route - handles OIDC response
app.get('/callback',
    passport.authenticate('oidc', { 
        failureRedirect: '/error',
        failureMessage: true
    }),
    (req, res) => {
        res.redirect('/profile');
    }
);

// Profile page - displays user info and discipline
app.get('/profile', ensureAuthenticated, (req, res) => {
    const user = req.user;
    
    res.send(`
        <!DOCTYPE html>
        <html lang="en">
        <head>
            <meta charset="UTF-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title>OAuth 2.0 Lab - Profile</title>
            <style>
                * { margin: 0; padding: 0; box-sizing: border-box; }
                body {
                    font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
                    background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
                    min-height: 100vh;
                    padding: 2rem;
                }
                .container {
                    max-width: 800px;
                    margin: 0 auto;
                }
                .card {
                    background: white;
                    border-radius: 20px;
                    box-shadow: 0 20px 60px rgba(0,0,0,0.3);
                    overflow: hidden;
                    margin-bottom: 2rem;
                }
                .card-header {
                    background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
                    color: white;
                    padding: 2rem;
                    text-align: center;
                }
                .card-header h1 { margin-bottom: 0.5rem; }
                .card-body { padding: 2rem; }
                .highlight-box {
                    background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%);
                    color: white;
                    padding: 2rem;
                    border-radius: 15px;
                    text-align: center;
                    margin-bottom: 2rem;
                }
                .highlight-box h2 { font-size: 1rem; opacity: 0.9; margin-bottom: 0.5rem; }
                .highlight-box .value { font-size: 2.5rem; font-weight: bold; }
                .info-grid {
                    display: grid;
                    grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
                    gap: 1rem;
                    margin-bottom: 2rem;
                }
                .info-item {
                    background: #f8f9fa;
                    padding: 1rem;
                    border-radius: 10px;
                }
                .info-item label {
                    display: block;
                    font-size: 0.85rem;
                    color: #888;
                    margin-bottom: 0.25rem;
                }
                .info-item span {
                    font-weight: 600;
                    color: #333;
                }
                .token-section {
                    background: #1a1a2e;
                    color: #00ff88;
                    padding: 1.5rem;
                    border-radius: 10px;
                    font-family: 'Courier New', monospace;
                    font-size: 0.85rem;
                    overflow-x: auto;
                    white-space: pre-wrap;
                    word-break: break-all;
                }
                .token-section h3 {
                    color: #fff;
                    margin-bottom: 1rem;
                    font-family: 'Segoe UI', sans-serif;
                }
                .logout-btn {
                    display: inline-block;
                    padding: 12px 30px;
                    background: #dc3545;
                    color: white;
                    text-decoration: none;
                    border-radius: 25px;
                    font-weight: 600;
                    transition: background 0.3s;
                }
                .logout-btn:hover { background: #c82333; }
                .success-badge {
                    display: inline-block;
                    background: #28a745;
                    color: white;
                    padding: 5px 15px;
                    border-radius: 20px;
                    font-size: 0.85rem;
                    margin-left: 10px;
                }
            </style>
        </head>
        <body>
            <div class="container">
                <div class="card">
                    <div class="card-header">
                        <h1>✅ Authentication Successful!</h1>
                        <p>You are logged in via Keycloak OIDC</p>
                    </div>
                    <div class="card-body">
                        <!-- DISCIPLINE HIGHLIGHT BOX -->
                        <div class="highlight-box">
                            <h2>📚 DISCIPLINE FROM ACCESS TOKEN</h2>
                            <div class="value">${user.discipline }</div>
                        </div>
                        
                        <!-- User Info Grid -->
                        <div class="info-grid">
                            <div class="info-item">
                                <label>Username</label>
                                <span>${user.username || 'N/A'}</span>
                            </div>
                            <div class="info-item">
                                <label>Display Name</label>
                                <span>${user.displayName || 'N/A'}</span>
                            </div>
                            <div class="info-item">
                                <label>Email</label>
                                <span>${user.email || 'N/A'}</span>
                            </div>
                            <div class="info-item">
                                <label>User ID</label>
                                <span>${user.id || 'N/A'}</span>
                            </div>
                        </div>

                        <!-- Access Token Payload -->
                        <div class="token-section">
                            <h3>🔑 Access Token Payload (Decoded)</h3>
${JSON.stringify(user.tokenPayload, null, 2)}
                        </div>
                        
                        <br><br>
                        <center>
                            <a href="/logout" class="logout-btn">🚪 Logout</a>
                        </center>
                    </div>
                </div>
            </div>
        </body>
        </html>
    `);
});

// Logout route
app.get('/logout', (req, res) => {
    const idToken = req.user?.idToken;
    
    req.logout((err) => {
        if (err) {
            console.error('Logout error:', err);
        }
        
        req.session.destroy();
        
        // Redirect to Keycloak logout
        const logoutUrl = `${process.env.KEYCLOAK_URL}/realms/${process.env.KEYCLOAK_REALM}/protocol/openid-connect/logout?post_logout_redirect_uri=${encodeURIComponent('http://localhost:3000')}&id_token_hint=${idToken}`;
        
        res.redirect(logoutUrl);
    });
});

// Error route
app.get('/error', (req, res) => {
    res.send(`
        <!DOCTYPE html>
        <html>
        <head>
            <title>Error</title>
            <style>
                body { 
                    font-family: Arial; 
                    display: flex; 
                    justify-content: center; 
                    align-items: center; 
                    height: 100vh; 
                    background: #f8d7da; 
                }
                .error-box { 
                    background: white; 
                    padding: 2rem; 
                    border-radius: 10px; 
                    text-align: center;
                    box-shadow: 0 5px 20px rgba(0,0,0,0.1);
                }
                a { color: #667eea; }
            </style>
        </head>
        <body>
            <div class="error-box">
                <h1>❌ Authentication Error</h1>
                <p>Something went wrong during authentication.</p>
                <p><a href="/">Try Again</a></p>
            </div>
        </body>
        </html>
    `);
});

// Start server
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log('╔════════════════════════════════════════════════════════════╗');
    console.log('║           OAuth 2.0 Lab Application Started                ║');
    console.log('╠════════════════════════════════════════════════════════════╣');
    console.log(`║  🌐 App URL:      http://localhost:${PORT}                    ║`);
    console.log(`║  🔐 Keycloak:     ${process.env.KEYCLOAK_URL}                 ║`);
    console.log(`║  🏰 Realm:        ${process.env.KEYCLOAK_REALM}                        ║`);
    console.log(`║  📋 Client ID:    ${process.env.CLIENT_ID}                   ║`);
    console.log(`║  📦 Scopes:       openid, profile, email, discipline        ║`);
    console.log('╚════════════════════════════════════════════════════════════╝');

});