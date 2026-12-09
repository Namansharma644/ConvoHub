import { useState } from "react";
import { useAuth } from "../context/AuthContext.jsx";
import { useNavigate } from "react-router";

function LogoutButton() {
    const { logout } = useAuth();
    const navigate = useNavigate();
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    const handleLogout = async () => {
        try {
            setLoading(true);
            await logout();
            navigate("/login", { replace: true });
        }
        catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to logout. Please try again."
            );
        }
        finally {
          setLoading(false);
        }
    }

    return(
    <>
        <button
            type="button"
            onClick={handleLogout}
            disabled={loading}
        >
            {loading ? "Logging out..." : "Logout"}
        </button>
        {error && <p role="alert">{error}</p>}
    </>
    );

}

export default LogoutButton;