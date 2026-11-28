import {Router} from "express";
import userController from "../controllers/user.controller.js";

const router=Router();

router.post("/register",userController.register);
router.post("/login",userController.login);
// router.post("/add_to_activity");
// router.get("/get_all_activity");

export default router;