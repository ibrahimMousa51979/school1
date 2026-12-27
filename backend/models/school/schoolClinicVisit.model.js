import mongoose from "mongoose";
const schema=new mongoose.Schema({
 student:{type:mongoose.Schema.Types.ObjectId,ref:"SchoolStudent",required:true,index:true},
 attendedBy:{type:mongoose.Schema.Types.ObjectId,ref:"User",required:true},
 visitAt:{type:Date,default:Date.now,required:true,index:true},
 reason:{type:String,required:true,trim:true,maxlength:250},
 actionTaken:{type:String,trim:true,default:"",maxlength:250},
 guardianContacted:{type:Boolean,default:false},
 disposition:{type:String,enum:["returned_to_class","sent_home","referred_for_help"],required:true}
},{timestamps:true});
schema.index({visitAt:-1,student:1});
export const schoolClinicVisitModel=mongoose.model("SchoolClinicVisit",schema);
