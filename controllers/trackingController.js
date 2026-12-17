import visitorModel from "../models/visitorModel.js";
import pageViewModel from "../models/pageViewModel.js";

export const trackPageView = async(req, res)=>{
    try{
        const {
            visitorId,
            sessionId,
            pagePath,
            pageTitle,
            referrer,
            source,
            deviceType,
            browser,
            os
        } = req.body;

        //Validate required fields
        if(
            !visitorId ||
            !sessionId ||
            !pagePath ||
            typeof visitorId !== "string" ||
            typeof sessionId !== "string" ||
            typeof pagePath !== "string"
        ){
            return res.status(400).json({
                success: false,
                message: "Missing or invalid tracking information"
            });
        }

        //Validate input lengths and page path
        if(
            visitorId.length > 100 ||
            sessionId.length > 100 ||
            pagePath.length > 500 ||
            !pagePath.startsWith("/")
        ){
            return res.status(400).json({
                success: false,
                message: "Invalid tracking data"
            });
        }

        //Fixed site ID: never trust a client-supplied siteId
        const siteId = "netcoremm";
        const now = new Date();

        //Create or update visitor
        await visitorModel.findOneAndUpdate(
            {
                siteId, visitorId
            },
            {
                $set:{
                    lastSeen: now,
                    deviceType: String(deviceType || "unknown").slice(0, 30),
                    browser: String(browser || "unknown").slice(0, 50),
                    os: String(os || "unknown").slice(0, 50)
                },
                $setOnInsert:{
                    siteId, visitorId, firstSeen: now
                },
                $inc:{
                    totalPageViews: 1
                }
            },
            {
                upsert: true,
                returnDocument: "after",
                runValidators: true
            }
        );

        //Save page view
        await pageViewModel.create({
            siteId, visitorId, sessionId, pagePath,
            pageTitle: String(pageTitle || "").slice(0, 200),
            referrer: String(referrer || "").slice(0, 500),
            source: String(source || "direct").slice(0, 100),
            createdAt: now
        });

        return res.status(201).json({
            success: true,
            message: "Page view tracked successfully"
        });

    }catch(err){
        console.log("Traffic Tracking Error:", err);

        return res.status(500).json({
            success: false,
            message: "Failed to track page view"
        });
    }
};