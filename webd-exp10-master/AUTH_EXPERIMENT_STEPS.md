# Adding User Authentication & MongoDB to Book API

### 1. Install New Dependencies
Install packages for database connection, password hashing, environment variables, and JWT.
```bash
npm install mongoose jsonwebtoken bcryptjs dotenv
```

### 2. Configure Environment Variables
Create a `.env` file to securely store the MongoDB connection string and JWT secret.

### 3. Create Database Models
Create a `models` folder:
- **User.js**: Define the user schema and use `bcryptjs` to hash passwords.
- **Book.js**: Define the schema for book data.

### 4. Implement Authentication Routes
Create `routes/auth.js` for registration and login endpoints. The login route verifies credentials and issues a JSON Web Token (JWT).

### 5. Add Authentication Middleware
Create `middleware/auth.js` to verify the JWT in the request headers. This will be used to protect specific routes.

### 6. Update Server Logic
Modify `server.js` to:
- Connect to MongoDB using `mongoose`.
- Register the new `/api/auth` routes.
- Apply the authentication middleware to the Add, Update, and Delete book endpoints so only logged-in users can modify data.

### 7. Update the Frontend UI
Modify `index.html` and `app.js` to:
- Add login and register forms.
- Store the JWT in `localStorage` upon successful login.
- Attach the token to the `Authorization` header when making protected API requests.
