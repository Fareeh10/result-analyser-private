const db = require("../config/connection");

module.exports = {
    getAllYears : async()=>{
        const allYears = await db.get().collection('dept').aggregate([ { $unwind: "$details" }, { $group: { _id: "$details.year" } }, { $sort: { _id: -1 } }, { $project: { _id: 0, year: "$_id" } } ]).toArray();
        return allYears;
    },

    getAllbatches : async(year)=>{
        const numericYear = Number(year)
        const dept_and_batch = await db.get().collection('dept').aggregate([
            { $unwind: "$details" },
            { $match: { "details.year": numericYear } },
            { $project: { _id: 0 , dept: 1, batches: "$details.batches" } }
        ]).toArray();
        return dept_and_batch
    }
}

