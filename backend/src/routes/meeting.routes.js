import {Router} from "express";
import meetingControllers from "../controllers/meeting.controller.js";
import authMiddleware from "../middlewares/auth.middleware.js";

const router=Router();

router.post("/create",authMiddleware,meetingControllers.meetingCreate);
router.get("/getMyMeeting",authMiddleware,meetingControllers.getMyMeeting);

export default router;