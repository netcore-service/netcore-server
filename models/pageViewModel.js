import mongoose from "mongoose";

const pageViewSchema = new mongoose.Schema({
    siteId:{
        type: String,
        required: true,
        default: "netcoremm"
    },
    visitorId:{
        type: String,
        required: true
    },
    sessionId:{
        type: String,
        required: true
    },
    pagePath:{
        type: String,
        default: ""
    },
    pageTitle:{
        type: String,
        default: ""
    },
    referrer:{
        type: String,
        default: ""
    },
    source:{
        type: String,
        default: "direct"
    },
    createdAt:{
        type: Date,
        default: Date.now
    }    
});

//Indexes for analytics queries
pageViewSchema.index({ createdAt: -1 });
pageViewSchema.index({
    siteId: 1,
    visitorId: 1,
    createdAt: -1
});

pageViewSchema.index({
    siteId: 1,
    pagePath: 1,
    createdAt: -1
});

pageViewSchema.index({
    siteId: 1,
    sessionId: 1
});

const pageViewModel = mongoose.model("pageview", pageViewSchema);
export default pageViewModel;