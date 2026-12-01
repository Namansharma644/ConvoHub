import jwt from "jsonwebtoken";


const authMiddleware=(req,res,next)=>{
    try
    {
        const token=req.cookies?.token;

        if(!token)
        {
            return res.status(401).json({
                message : "authentication required"
            });
        }

        const decode=jwt.verify(
            token,
            process.env.JWT_SECRET
        );

        req.user=decode;
        next();
    }
    catch(err)
    {
        console.log(err);
        return res.status(401).json({
            messgae : "Authentication Required"      
        });
    }
}

export default authMiddleware;
