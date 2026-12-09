import { useState } from "react";
import api from '../api/axios.js';
import { useAuth } from "../context/AuthContext.jsx";
import { useNavigate } from "react-router";

function LoginForm() {
    const [username, setUsername] = useState("");
    const [password, setPassword] = useState("");
    const [loading,setLoading]=useState(false);
    const [error, setError] = useState("");
    const {login}=useAuth();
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

        setError("");
        setLoading(true);

        try{
            const response=await api.post("/user/login",{
                 username,
                 password
            });
    
            console.log("login successfull...",response.data);
            login(response.data.user);
            navigate("/dashboard", { replace: true });

            
            setUsername("");
            setPassword("");
        }
        catch(err)
        {
           setError( err.response?.data?.message || "Unable to login. Please try again.")
        }
        finally
        {
           setLoading(false);
        }
    }

    return (
            <form onSubmit={handleSubmit}>
                <input
                    type="text"
                    value={username}
                    onChange={(e) =>{
                                setUsername(e.target.value)
                                setError("")
                            }}
                    placeholder="Enter Username"
                    required
                />
                <input
                    type="password"
                    value={password}
                    onChange={(e) =>{
                        setPassword(e.target.value)
                        setError("")
                    }}
                    placeholder="Enter Password"
                    required
                />

                <button type="submit" disabled={loading}>
                        {loading ? "Logging in..." : "Login"}
                    </button>
                {error && <p role="alert">{error}</p>}
            </form>
    )
}

export default LoginForm;