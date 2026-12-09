import { user } from "../model/user.model.js";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";

const register = async (req, res) => {
    try {
        let { name, username, Password } = req.body;

        if (!name || !username || !Password) {
            return res.status(400).json({
                message: "All feild are Required For account Creation"
            });
        }

        const existUser = await user.findOne({
            username
        });

        console.log(existUser);

        if (existUser) {
            return res.status(409).json({
                message: "User already exists"
            });
        }

        const hashPassword = await bcrypt.hash(Password, 10);

        const newUser = await user.create({
            name,
            username,
            Password: hashPassword
        });

        console.log(newUser);

        const token = jwt.sign(
            {
                userId: newUser._id,
                username: newUser.username
            },
            process.env.JWT_SECRET,
            {
                expiresIn: process.env.JWT_EXPIRES_IN || "1d"
            }
        )

        res.cookie("token", token, {
            httpOnly: true,
            secure: false,
            sameSite: "lax",
            maxAge: 24 * 60 * 60 * 1000
        });

        return res.status(201).json({
            message: "Register SucessFull",
            user: {
                userId: newUser._id,
                name: newUser.name,
                username: newUser.username
            }
        });
    }
    catch (error) {
        console.error("Registration error:", error);

        return res.status(500).json({
            message: "Server error"
        });
    }
}

const login = async (req, res) => {
    try {

        let { username, password } = req.body;

        if (!username || !password) {
            return res.status(400).json({
                message: "All feild are required"
            });
        }

        const existUser = await user.findOne({
            username
        }).select("+Password");

        console.log(existUser);

        if (!existUser) {
            return res.status(400).json({
                message: "something went wrong !"
            });
        }

        const isCorrect = await bcrypt.compare(password, existUser.Password);
        console.log(isCorrect);
        if (!isCorrect) {
            return res.status(400).json({
                message: "something went wrong !"
            });
        }

        const token = jwt.sign(
            {
                userId: existUser._id,
                username: existUser.username
            },
            process.env.JWT_SECRET,
            {
                expiresIn: process.env.JWT_EXPIRES_IN || "1d"
            }
        )

        res.cookie("token", token, {
            httpOnly: true,
            secure: false,
            sameSite: "lax",
            maxAge: 24 * 60 * 60 * 1000
        });

        return res.status(200).json({
            success: true,
            message: "Login successful",
            user: {
                id: existUser._id,
                username: existUser.username
            }
        });
    }
    catch (error) {
        console.error("Registration error:", error);

        return res.status(500).json({
            message: "Server error"
        });
    }
}

const getProfile = async (req, res) => {
    try {
        const existUser = await user.findById(req.user.userId).select("-password -token");


        if (!existUser) {
            return res.status(404).json({
                message: "user not found"
            });
        }

        return res.status(200).json({
            message: "Profile Fetched Sucess",
            user: {
                userId: existUser._id,
                username: existUser.username
            }
        });
    }
    catch (err) {
        return res.status(500).json({
            message: "Something went wrong !!",
        });
    }
}

const logout = async (req, res) => {
    try {
        res.clearCookie("token", {
            httpOnly: true,
            secure: false,
            sameSite: "lax"
        });

        return res.status(201).json({
            message: "logout success"
        })
    }
    catch (err) {
        return res.status(500).json({
            message: "Something went wrong !!",
        });
    }
}



export default {
    register,
    login,
    getProfile,
    logout
};