import {Jimp} from 'jimp'
import {Files} from './files'
import {Config} from './config'
export const assets={logo:'src/assets/logo/logo.png',icon:'public/favicon.ico',background:'src/assets/images/custom-login.png',avatar:'src/assets/images/profile.jpg',homeBg:'src/assets/images/custom-home.png',navBg:'src/assets/images/custom-nav.png'}
export type Asset=keyof typeof assets
function favicon(png:Buffer){
 const header=Buffer.alloc(22)
 header.writeUInt16LE(1,2);header.writeUInt16LE(1,4)
 header[6]=header[7]=64;header.writeUInt16LE(1,10);header.writeUInt16LE(32,12)
 header.writeUInt32LE(png.length,14);header.writeUInt32LE(22,18)
 return Buffer.concat([header,png])
}
export async function image(data:Buffer):Promise<InstanceType<typeof Jimp>>{
 if(data.length>8*1024*1024||data.length<24)throw Error('请选择 8 MB 内的有效图片')
 // ICO 目录可能包含多种尺寸，优先选取大图。
 if(data.readUInt32LE(0)===65536){
 const entries=Array.from({length:Math.min(data.readUInt16LE(4),128)},(_,i)=>6+i*16)
 const offset=entries.sort((a,b)=>(data[b]||256)-(data[a]||256))[0]
 const start=data.readUInt32LE(offset+12)
 data=data.subarray(start,start+data.readUInt32LE(offset+8))
 if(data.readUInt32LE(0)===40&&[24,32].includes(data.readUInt16LE(14))){
 const w=data.readUInt32LE(4),h=data.readUInt32LE(8)/2,bpp=data.readUInt16LE(14)/8
 if(!w||!h||w>256||h>256||!Number.isInteger(h))throw Error('ICO 尺寸错误')
 const bitmap=new Jimp({width:w,height:h})
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
 const i=40+(h-y-1)*Math.ceil(w*bpp/4)*4+x*bpp
 if(i+bpp>data.length)throw Error('ICO 内容不完整')
 bitmap.bitmap.data.set([data[i+2],data[i+1],data[i],bpp===4?data[i+3]:255],(y*w+x)*4)
 }
 return bitmap
 }
 }
 if(data.readUInt32BE(0)===0x89504e47){
 if(data.readUInt32BE(16)*data.readUInt32BE(20)>16000000)throw Error('图片超过 1600 万像素')
 }else if(data.readUInt16BE(0)!==0xffd8)throw Error('请使用 PNG、JPEG 或 ICO')
 const result=await Jimp.fromBuffer(data,{'image/jpeg':{maxResolutionInMP:16,maxMemoryUsageInMB:192}})
 if(result.width*result.height>16000000)throw Error('图片尺寸过大')
 return new Jimp(result.bitmap)
}
export async function resources(c:Config){
 const out:Files=new Map()
 for(const key of Object.keys(assets) as Asset[]){
 const url=c[key]||(key==='icon'?c.logo:'')
 if(!url)continue
 const bitmap=await image(Buffer.from(url.split(',')[1],'base64'))
 const data=key==='icon'?favicon(await bitmap.contain({w:64,h:64}).getBuffer('image/png')):await bitmap.getBuffer(key==='avatar'?'image/jpeg':'image/png')
 out.set(assets[key],data)
 }
 return out
}
