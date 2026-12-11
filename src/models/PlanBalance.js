const mongoose=require('mongoose');
const schema=new mongoose.Schema({ownerKey:{type:String,required:true,unique:true,index:true},credits:{type:Number,default:0,min:0},lastRechargePlan:{type:String,enum:['pro','ultra'],default:null},lastRechargeAt:{type:Date,default:null},totalRecharged:{type:Number,default:0},totalUsed:{type:Number,default:0}},{timestamps:true});
module.exports=mongoose.model('PlanBalance',schema);
