const mongoose=require("mongoose");
const schema=new mongoose.Schema({
 slug:{type:String,unique:true,index:true,required:true},
 category:{type:String,required:true,maxlength:50},
 template:{type:String,required:true,maxlength:80},
 plan:{type:String,enum:["free","pro","ultra"],default:"free"},
 mode:{type:String,enum:['normal','3d'],default:'normal'},
 names:{first:{type:String,required:true,maxlength:40},second:{type:String,required:true,maxlength:40}},
 photos:{first:{type:String,default:""},second:{type:String,default:""},gallery:[String]},
 message:{type:String,default:"",maxlength:1000},
 settings:{theme:{type:String,default:"rose"},music:{type:String,default:""},question:{type:String,default:"Will you be mine?"},passwordHash:{type:String,default:""}},
 views:{type:Number,default:0},
 published:{type:Boolean,default:true},
 ownerKey:{type:String,required:true,index:true},
 createdAt:{type:Date,default:Date.now}
},{timestamps:true});
module.exports=mongoose.model("Surprise",schema);
