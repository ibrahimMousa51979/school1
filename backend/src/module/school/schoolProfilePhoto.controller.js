import mongoose from "mongoose";
import { schoolProfilePhotoModel } from "../../../models/school/schoolProfilePhoto.model.js";
import { schoolStudentModel } from "../../../models/school/schoolStudent.model.js";
import { schoolGuardianModel } from "../../../models/school/schoolGuardian.model.js";
import { userModel } from "../../../models/user/user.model.js";
const leaders=["admin","school_admin","vice_principal"];
const staff=["admin","school_admin","vice_principal","teacher","supervisor","floor_supervisor","transport_manager","bus_supervisor","driver","accountant","accounting_manager","receptionist","security","cleaner","nurse"];
const error=(res,message,status=400)=>res.status(status).json({message});
const isId=(id)=>mongoose.Types.ObjectId.isValid(String(id||""));
function decodePhoto(value){
 const match=String(value||"").trim().match(/^data:(image\/(?:jpeg|jpg|png|webp))(?:;[^,]*)?;base64,([A-Za-z0-9+/=\s]+)$/i);
 if(!match)throw new Error("اختر صورة JPEG أو PNG أو WebP.");
 match[1]=match[1].toLowerCase().replace("image/jpg","image/jpeg");
 const data=Buffer.from(match[2].replace(/\s/g,""),"base64");
 if(!data.length||data.length>1024*1024)throw new Error("الصورة أكبر من 1 ميجابايت. اختر صورة أصغر.");
 const valid=match[1]==="image/jpeg"?data[0]===0xff&&data[1]===0xd8&&data[2]===0xff:match[1]==="image/png"?data.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])):data.toString("ascii",0,4)==="RIFF"&&data.toString("ascii",8,12)==="WEBP";
 if(!valid)throw new Error("محتوى الصورة غير سليم. جرّب صورة أخرى.");
 return {contentType:match[1],data};
}
function sendPhoto(res,photo){if(!photo||!photo.data)return error(res,"لا توجد صورة شخصية محفوظة بعد.",404);const data=Buffer.isBuffer(photo.data)?photo.data:Buffer.from(photo.data.buffer||photo.data);res.set({"Content-Type":photo.contentType,"Content-Length":data.length,"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"});return res.send(data);}
export const getUserPhoto=async(req,res)=>{if(!isId(req.params.id))return error(res,"Invalid user ID.");if(String(req.user._id)!==req.params.id&&!leaders.includes(req.user.role))return error(res,"You cannot view this profile photo.",403);const photo=await schoolProfilePhotoModel.findOne({ownerType:"user",ownerId:req.params.id}).lean();return sendPhoto(res,photo);};
export const getOwnPhoto=async(req,res)=>{const photo=await schoolProfilePhotoModel.findOne({ownerType:"user",ownerId:req.user._id}).lean();return sendPhoto(res,photo);};
export const uploadOwnPhoto=async(req,res)=>{try{const photo=decodePhoto(req.body?.photoData);await schoolProfilePhotoModel.findOneAndUpdate({ownerType:"user",ownerId:req.user._id},{$set:photo},{upsert:true,new:true,setDefaultsOnInsert:true});return res.json({message:"تم حفظ الصورة الشخصية.",contentType:photo.contentType,bytes:photo.data.length});}catch(e){console.error("profile photo save failed",e);return error(res,e.message||"تعذّر حفظ الصورة.");}};
export const getStudentPhoto=async(req,res)=>{if(!isId(req.params.id))return error(res,"Invalid student ID.");if(req.user.role==="parent"){const linked=await schoolGuardianModel.exists({user:req.user._id,students:req.params.id});if(!linked)return error(res,"You cannot view this student photo.",403);}else if(!staff.includes(req.user.role))return error(res,"You cannot view this student photo.",403);const photo=await schoolProfilePhotoModel.findOne({ownerType:"student",ownerId:req.params.id}).lean();return sendPhoto(res,photo);};
export const uploadStudentPhoto=async(req,res)=>{try{if(!isId(req.params.id))return error(res,"Invalid student ID.");if(!await schoolStudentModel.exists({_id:req.params.id}))return error(res,"Student not found.",404);const photo=decodePhoto(req.body?.photoData);await schoolProfilePhotoModel.findOneAndUpdate({ownerType:"student",ownerId:req.params.id},{$set:photo},{upsert:true,new:true,setDefaultsOnInsert:true});return res.json({message:"تم حفظ صورة الطالب.",contentType:photo.contentType,bytes:photo.data.length});}catch(e){console.error("profile photo save failed",e);return error(res,e.message||"تعذّر حفظ الصورة.");}};
