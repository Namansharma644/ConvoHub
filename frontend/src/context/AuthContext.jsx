import {
    createContext,
    useContext,
    useState,
    useEffect
} from "react";
import api from "../api/axios";

const AuthContext = createContext(null);

export function AuthProvider({children}){
    const [user,setUser]=useState(null);
    const [loading,setLoading]=useState(true);

    useEffect(()=>{
        async function checkAuth(){
            try{
              const response=await api.get("/user/me");

              setUser(response.data.user);
            }
            catch(err)
            {
                setUser(null);

                if(err.response?.status!=401)
                {
                    console.error("Authentication check failed:", err);
                }
            }
            finally
            {
              setLoading(false);
            }
        } 

        checkAuth();
    },[]);

    const login=(userData)=>{
        setUser(userData);
    }

    const logout=async ()=>{
        await api.post("/user/logout");

        setUser(null);
    }

    const isAuthenticated = Boolean(user);

    const value={
        user,
        login,
        logout,
        isAuthenticated,
        loading
    }

    return (
         <AuthContext.Provider value={value}>
            {children}
        </AuthContext.Provider>
    )
}

export function useAuth() {
    const context = useContext(AuthContext);

    if (context === null) {
        throw new Error("useAuth must be used within AuthProvider");
    }

    return context;
}