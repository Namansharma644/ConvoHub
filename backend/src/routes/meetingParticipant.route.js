import {Router} from "express";
import meetingParticipantController from "../controllers/meetingParticipant.controller.js";
import authMiddleware from "../middlewares/auth.middleware.js";

const router=Router();

router.post("/join",authMiddleware,meetingParticipantController.joinMeeting);
router.post("/leave",authMiddleware,meetingParticipantController.leaveMeeting);
router.get("/:meetingCode",authMiddleware,meetingParticipantController.meetingDetail);

export default router;