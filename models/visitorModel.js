import mongoose from "mongoose";

const visitorSchema = new mongoose.Schema({
    siteId:{
        type: String,
        required: true,
        default: "netcoremm"
    },
    visitorId:{
        type: String,
        required: true
    },
    firstSeen:{
        type: Date,
        default: Date.now
    },
    lastSeen:{
        type: Date,
        default: Date.now
    },
    totalPageViews:{
        type: Number,
        default: 0
    },
    deviceType:{
        type: String,
        default: "unknown"
    },
    browser:{
        type: String,
        default: "unknown"
    },
    os:{
        type: String,
        default: "unknown"
    },
    country:{
        type: String,
        default: "unknown"
    }
},{
    timestamps: true
});

//One visitor per site and browser ID
visitorSchema.index(
    { siteId: 1, visitorId: 1 },
    { unique: true }
);

visitorSchema.index({ lastSeen: -1 });

const visitorModel = mongoose.model("visitor", visitorSchema);
export default visitorModel;