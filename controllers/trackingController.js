import visitorModel from "../models/visitorModel.js";
import pageViewModel from "../models/pageViewModel.js";

import geoip from "geoip-lite";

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

        //Get visitor IP address
        const visitorIP = req.ip;
        //Find visitor country
        const geo = geoip.lookup(visitorIP);

        const country = geo?.country || "Unknown";

        console.log("IP:", visitorIP);
        console.log("GeoIP result:", geo);
        console.log("Country:", country);
        console.log("req.ip:", req.ip);
        console.log("X-Forwarded-For:", req.headers["x-forwarded-for"]);
        console.log("X-Real-IP:", req.headers["x-real-ip"]);
        console.log("Remote Address:", req.socket.remoteAddress);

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
                    os: String(os || "unknown").slice(0, 50),
                    country: String(country || "unknown").slice(0, 50)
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

//Get visitor list
export const getVisitors = async(req, res)=>{
    try{
        const page = Math.max(1, Number(req.query.page) || 1);
        const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 20));
        const skip = (page - 1) * limit;

        const [visitors, totalVisitors] = await Promise.all([
            visitorModel.find({ siteId: "netcoremm" })
                .sort({ lastSeen: -1 })
                .skip(skip)
                .limit(limit)
                .select("visitorId firstSeen lastSeen totalPageViews deviceType browser os country")
                .lean(),
            visitorModel.countDocuments({
                siteId: "netcoremm"
            })
        ]);

        return res.status(200).json({
            success: true,
            data:{
                visitors,
                pagination:{
                    currentPage: page,
                    totalPages: Math.ceil(totalVisitors / limit),
                    totalVisitors,
                    limit
                }
            }
        });
    }catch(err){
        console.log("Get Visitors Error:", err);
        return res.status(500).json({
            success: false,
            message: "Unable to retrieve visitors."
        });
    }
};

//Get Visitor Details and page view history
export const getVisitorDetails = async(req, res)=>{
    try{
        const { visitorId } = req.params;

        const visitor = await visitorModel.fineOne({
            siteId: "netcoremm",
            visitorId
        }).lean();

        if(!visitor){
            return res.status(404).json({
                success: false,
                message: "Visitor not found."
            });
        }

        const pageViews = await pageViewModel.find({
            siteId: "netcoremm",
            visitorId
        })
        .sort({ createdAt: -1 })
        .limit(100)
        .select("pagePath pageTitle referrer source createdAt")
        .lean();

        return res.status(200).json({
            success: true,
            data:{
                visitor,
                pageViews
            }
        });

    }catch(err){
        console.log("Visitor Details Error:", err);

        return res.status(500).json({
            success: false,
            message: "Unable to retrieve visitor details."
        });
    }
};