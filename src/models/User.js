const mongoose=require('mongoose');
const schema=new mongoose.Schema({googleId:{type:String,default:undefined,sparse:true,index:true},email:{type:String,required:true,lowercase:true,trim:true,unique:true,index:true},name:{type:String,required:true,maxlength:120},picture:{type:String,default:''},passwordHash:{type:String,default:undefined,select:false},ownerKey:{type:String,required:true,unique:true,index:true},lastLoginAt:{type:Date}},{timestamps:true});
module.exports=mongoose.model('User',schema);
