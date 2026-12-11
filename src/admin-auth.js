const crypto=require('crypto');
const cookieName='sx_admin_session';
const safeEqual=(a,b)=>{const x=Buffer.from(String(a)),y=Buffer.from(String(b));return x.length===y.length&&crypto.timingSafeEqual(x,y)};
function sign(value){return crypto.createHmac('sha256',process.env.ADMIN_SESSION_SECRET).update(value).digest('hex')}
function token(email){const payload=Buffer.from(JSON.stringify({email,exp:Date.now()+8*60*60*1000})).toString('base64url');return payload+'.'+sign(payload)}
function verify(value){try{const [payload,signature]=String(value||'').split('.');if(!payload||!signature||!safeEqual(signature,sign(payload)))return null;const data=JSON.parse(Buffer.from(payload,'base64url').toString());return data.exp>Date.now()&&data.email===process.env.ADMIN_EMAIL?data:null}catch{return null}}
function requireAdmin(req,res,next){const data=verify(req.cookies?.[cookieName]);if(!data)return res.status(401).json({error:'Admin login required'});req.admin=data;next()}
module.exports={cookieName,token,requireAdmin,safeEqual};
