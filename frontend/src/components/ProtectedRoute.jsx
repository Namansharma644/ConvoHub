import { Navigate } from "react-router";
import { useAuth } from "../context/AuthContext.jsx";

function ProtectedRoute({children}){
    const {isAuthenticated,loading}=useAuth();

    if(loading)
    {
       return <p>Checking authentication...</p>;
    }

    if(!isAuthenticated)
    {
        return <Navigate to="/login" replace/>
    }

    return children;
}

export default ProtectedRoute;