import visitorModel from "../models/visitorModel.js";
import pageViewModel from "../models/pageViewModel.js";

//Get Website tracking summary
export const getTrackingSummary = async(req, res)=>{
    try{
        const range = req.body?.range ?? req.query?.range ?? "7d";
        const allowedRanges = ["today","7d","30d"];

        if(!allowedRanges.includes(range)){
            return res.status(400).json({
                success: false,
                message: "Invalid date range"
            });
        }

        //Current Myanmar date
        const now = new Date();
        const MYANMAR_OFFSET = 6.5 * 60 * 60 * 1000;
        const myanmarNow = new Date(
            now.getTime() + MYANMAR_OFFSET
        );

        const [ year, month, day ] = myanmarNow
            .toISOString()
            .slice(0, 10)
            .split("-")
            .map(Number);

        //Determine reporting period
        const daysBack = {
            today: 0,
            "7d": 6,
            "30d": 29
        }[range];

        //Calculate starting Myanmar calendar date
        const startCalendarDate = new Date(
                Date.UTC(year, month - 1, day - daysBack)
        )
        const startDateString = startCalendarDate
            .toISOString()
            .slice(0, 10);

        //Convert Myanmar midnight into UTC timestamp
        const startDate = new Date(
            `${startDateString}T00:00:00+06:30`
        );

        const siteId = "netcoremm";

        //Count page view in selected period
        const totalPageViews = await pageViewModel.countDocuments({
            siteId,
            createdAt:{
                $gte: startDate,
                $lte: now
            }            
        });

        //Count unique visitors in selected period
        const uniqueVisitorIds = await pageViewModel.distinct(
            "visitorId",
            {
                siteId,
                createdAt:{
                    $gte: startDate,
                    $lte: now
                }
            }
        );
        const totalVisitors = uniqueVisitorIds.length;

        //Active visitors in the last 5 minutes
        const fiveMinutesAgo = new Date(
            now.getTime() - 5 * 60 * 1000
        );
        const activeVisitors = await visitorModel.countDocuments({
            siteId,
            lastSeen:{
                $gte: fiveMinutesAgo                
            }
        });

        //Daily page views
        const dailyTraffic = await pageViewModel.aggregate([
            {
                $match:{
                    siteId,
                    createdAt:{
                        $gte: startDate,
                        $lte: now
                    }
                }
            },
            {
                $group:{
                    _id:{
                        $dateToString:{
                            format: "%Y-%m-%d",
                            date: "$createdAt",
                            timezone: "Asia/Yangon"
                        }
                    },
                    pageViews:{
                        $sum: 1
                    },
                    visitors:{
                        $addToSet: "$visitorId"
                    }
                }
            },
            {
                $project:{
                    _id: 0,
                    date: "$_id",
                    pageViews: 1,
                    visitors:{
                        $size: "$visitors"
                    }                    
                }
            },
            {
                $sort:{
                    date: 1
                }
            }
        ]);

        //Most visited pages
        const popularPages = await pageViewModel.aggregate([
            {
                $match:{
                    siteId,
                    createdAt:{
                        $gte: startDate,
                        $lte: now
                    }
                }
            },
            {
                $group:{
                    _id: "$pagePath",
                    views:{
                        $sum: 1
                    }
                }
            },
            {
                $sort:{
                    views: -1
                }
            },
            {
                $limit: 6
            },
            {
                $project:{
                    _id: 0,
                    pagePath: "$_id",
                    views: 1
                }
            }
        ]);

        return res.status(200).json({
            success: true,
            data:{
                range, totalVisitors, totalPageViews, activeVisitors, dailyTraffic, popularPages
            }
        });

    }catch(err){
        console.log("Traffic Report Error:", err);

        return res.status(500).json({
            success: false,
            message: "Failed to retrieve traffic report"
        });
    }
}