import express from "express";
import { rateLimit } from "express-rate-limit";
const router = express.Router();

//Import Controllers
import { createaccount, verifyotp, loginaccount, fetchaccdatas, refresh, getuseracclist } from "../controllers/accountController.js";
import { inquiryformdata, fetchinquirydatas, clearinquiryhistory, fetchallinquirydatas } from "../controllers/inquiryformController.js";
import { verifyToken } from "../middlewares/verifytokenMiddleware.js";
import { trackPageView, getVisitors, getVisitorDetails } from "../controllers/trackingController.js";
import { getTrackingSummary } from "../controllers/trackingReportController.js";

router.post("/createaccount", createaccount);
router.post("/verifyotp", verifyotp);
router.post("/loginaccount", loginaccount);
router.post("/sendinquiryformdata", verifyToken, inquiryformdata);
router.get("/fetchaccdatas", verifyToken, fetchaccdatas);
router.get("/fetchinquirydatas", verifyToken, fetchinquirydatas);
router.delete("/clearinquiryhistory", verifyToken, clearinquiryhistory);
router.get("/fetchallinquirydatas", fetchallinquirydatas);
router.get("/getuseracclist", getuseracclist);

router.post("/refresh", refresh);

//Public website tracking endpoint
const trackingLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 300,
    standardHeaders: true,
    legacyHeaders: false,
    message:{
        success: false,
        message: "Too many tracking request. Try again later."
    }
});
router.post("/tracking", trackingLimiter, trackPageView);
router.get("/visitors", getVisitors);
router.get("/visitors/:visitorId", getVisitorDetails);

//Traffic Report to Main Dashboard
router.get("/trafficreportsummary", getTrackingSummary);

export default router;