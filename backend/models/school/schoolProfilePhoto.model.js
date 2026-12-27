import mongoose from "mongoose";
const schema=new mongoose.Schema({ownerType:{type:String,enum:["user","student"],required:true},ownerId:{type:mongoose.Schema.Types.ObjectId,required:true},contentType:{type:String,enum:["image/jpeg","image/png","image/webp"],required:true},data:{type:Buffer,required:true}},{timestamps:true});
schema.index({ownerType:1,ownerId:1},{unique:true});
export const schoolProfilePhotoModel=mongoose.models.SchoolProfilePhoto||mongoose.model("SchoolProfilePhoto",schema);
