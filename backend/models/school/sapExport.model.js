import mongoose from "mongoose";
const schema = new mongoose.Schema({
 transaction:{type:mongoose.Schema.Types.ObjectId,ref:"SchoolFinanceTransaction",required:true,unique:true},
 status:{type:String,enum:["pending","synced","failed"],default:"pending",index:true},
 sapEntryNumber:{type:Number,default:null},error:{type:String,default:""},syncedAt:{type:Date,default:null}
},{timestamps:true});
export const sapExportModel=mongoose.models.SchoolSapExport||mongoose.model("SchoolSapExport",schema);
