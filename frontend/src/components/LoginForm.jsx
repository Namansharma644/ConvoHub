import { useState } from "react";
import api from '../api/axios.js';
import { useAuth } from "../context/AuthContext.jsx";
import { useNavigate } from "react-router";
import { Link } from "react-router";
import './AuthPage.css';

function LoginForm() {
    const [username, setUsername] = useState("");
    const [password, setPassword] = useState("");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const { login } = useAuth();
    const navigate = useNavigate();

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (username.trim().length < 3) {
            setError("Username must contain at least 3 characters");
            return;
        }

        if (password.length < 3) {
            setError("Password must contain at least 3 characters");
            return;
        }

        setError("");
        setLoading(true);

        try {
            const response = await api.post("/user/login", {
                username,
                password
            });

            console.log("login successfull...", response.data);
            login(response.data.user);
            navigate("/dashboard", { replace: true });


            setUsername("");
            setPassword("");
        }
        catch (err) {
            setError(err.response?.data?.message || "Unable to login. Please try again.")
        }
        finally {
            setLoading(false);
        }
    }

    return (
        <main className="auth-page">

            <section className="auth-visual">

                <div className="auth-brand">
                    <h1>ConvoHub</h1>
                </div>

                <div className="auth-visual-content">
                    <h2>Meet. Share. Get things done.</h2>

                    <p>
                        Bring your people together.
                        Connect from anywhere and make
                        every conversation count.
                    </p>
                </div>

                <div className="auth-footer">
                    Connect. Collaborate. Communicate.
                </div>

            </section>

            <section className="auth-form-section">

                <form
                    className="auth-card"
                    onSubmit={handleSubmit}
                >

                    <div className="auth-heading">
                        <h2>Welcome Back!</h2>

                        <p>
                            Sign in to continue to your account.
                        </p>
                    </div>


                    <div className="auth-field">

                        <label htmlFor="login-username">
                            Username
                        </label>

                        <input
                            id="login-username"
                            type="text"
                            value={username}
                            onChange={(e) => {
                                setUsername(e.target.value);
                                setError("");
                            }}
                            placeholder="Enter your username"
                            autoComplete="username"
                            required
                        />

                    </div>

                    <div className="auth-field">

                        <label htmlFor="login-password">
                            Password
                        </label>

                        <input
                            id="login-password"
                            type="password"
                            value={password}
                            onChange={(e) => {
                                setPassword(e.target.value);
                                setError("");
                            }}
                            placeholder="Enter your password"
                            autoComplete="current-password"
                            required
                        />

                    </div>

                    {error && (
                        <p className="auth-error" role="alert">
                            {error}
                        </p>
                    )}

                    <button
                        type="submit"
                        className="auth-submit"
                        disabled={loading}
                    >
                        {loading ? "Logging in..." : "Sign In"}
                    </button>


                    <p className="auth-switch">
                        Don't have an account?

                        <Link to="/register">
                            {" "}Create Account
                        </Link>
                    </p>

                </form>

            </section>

        </main>
    );
}

export default LoginForm;