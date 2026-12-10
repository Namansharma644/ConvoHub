import { useState } from "react";
import api from "../api/axios";
import { useAuth } from "../context/AuthContext";
import { useNavigate } from "react-router";

function RegisterPage() {
    const [name, setName] = useState("");
    const [username, setUsername] = useState("");
    const [password, setPassword] = useState("");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const { login } = useAuth();
    const navigate=useNavigate();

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
                Password : password
            });

            console.log("register sucessfully", response.data);
            login(response.data.user);
            navigate("/dashboard",{replace : true});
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
        <form onSubmit={handleSubmit}>
            <input
                type="text"
                value={name}
                onChange={(e) => {
                    setName(e.target.value);
                    setError("");
                }}
                required
            />
            <input
                type="text"
                value={username}
                onChange={(e) => {
                    setUsername(e.target.value);
                    setError("");
                }}
                required
            />
            <input
                type="password"
                value={password}
                onChange={(e) => {
                    setPassword(e.target.value);
                    setError("");
                }}
                required
            />
            <button type="submit" disabled={loading}>
                {loading ? "Registering.." : "Register"}
            </button>
            {error && <p role="alert">{error}</p>}
        </form>
    )
}

export default RegisterPage;