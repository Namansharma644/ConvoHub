import {Router} from "express";
import meetingParticipantController from "../controllers/meetingParticipant.controller.js";
import authMiddleware from "../middlewares/auth.middleware.js";

const router=Router();

router.post("/join",authMiddleware,meetingParticipantController.joinMeeting);
router.get("/:meetingCode",authMiddleware,meetingParticipantController.meetingDetail);

export default router;