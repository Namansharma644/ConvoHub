import { useState } from "react";
import api from "../api/axios";
import { useAuth } from "../context/AuthContext";
import { useNavigate } from "react-router";
import { Link } from "react-router";
import "./AuthPage.css";

function RegisterPage() {
    const [name, setName] = useState("");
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

        if (name.trim().length < 3) {
            setError("name must contain at least 3 characters");
            return;
        }



        try {
            setLoading(true);

            const response = await api.post("/user/register", {
                name,
                username,
                Password: password
            });

            console.log("register sucessfully", response.data);
            login(response.data.user);
            navigate("/dashboard", { replace: true });
            setName("");
            setPassword("");
            setUsername("");
        }
        catch (error) {
            setError(error.response?.data?.message || "unable to register user");
        }
        finally {
            setLoading(false);
        }
    }

    return (
        <main className="auth-page">

            {/* Left Branding Panel */}
            <section className="auth-visual">

                <div className="auth-brand">
                    <h1>ConvoHub</h1>
                </div>

                <div className="auth-visual-content">
                    <h2>Your conversations start here.</h2>

                    <p>
                        Create your account and bring your
                        people together. Connect, collaborate
                        and communicate from anywhere.
                    </p>
                </div>

                <div className="auth-footer">
                    Connect. Collaborate. Communicate.
                </div>

            </section>

            {/* Right Registration Panel */}
            <section className="auth-form-section">

                <form
                    className="auth-card"
                    onSubmit={handleSubmit}
                >

                    <div className="auth-heading">
                        <h2>Create Account</h2>
                        <p>Join ConvoHub and start connecting.</p>
                    </div>

                    {/* Name */}
                    <div className="auth-field">
                        <label htmlFor="register-name">Full Name</label>

                        <input
                            id="register-name"
                            type="text"
                            value={name}
                            onChange={(e) => {
                                setName(e.target.value);
                                setError("");
                            }}
                            placeholder="Enter your full name"
                            autoComplete="name"
                            required
                        />
                    </div>

                    {/* Username */}
                    <div className="auth-field">
                        <label htmlFor="register-username">Username</label>

                        <input
                            id="register-username"
                            type="text"
                            value={username}
                            onChange={(e) => {
                                setUsername(e.target.value);
                                setError("");
                            }}
                            placeholder="Choose a username"
                            autoComplete="username"
                            required
                        />
                    </div>

                    {/* Password */}
                    <div className="auth-field">
                        <label htmlFor="register-password">Password</label>

                        <input
                            id="register-password"
                            type="password"
                            value={password}
                            onChange={(e) => {
                                setPassword(e.target.value);
                                setError("");
                            }}
                            placeholder="Create a password"
                            autoComplete="new-password"
                            required
                        />
                    </div>

                    {/* Error */}
                    {error && (
                        <p className="auth-error" role="alert">
                            {error}
                        </p>
                    )}

                    {/* Submit */}
                    <button
                        type="submit"
                        className="auth-submit"
                        disabled={loading}
                    >
                        {loading ? "Creating Account..." : "Create Account"}
                    </button>

                    {/* Login Link */}
                    <p className="auth-switch">
                        Already have an account?
                        <Link to="/login"> Login</Link>
                    </p>

                </form>

            </section>

        </main>
    );
}

export default RegisterPage;