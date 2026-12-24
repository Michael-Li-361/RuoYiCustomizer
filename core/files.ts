import fs from 'node:fs'
import path from 'node:path'
import {crc32} from 'node:zlib'
import {pipeline} from 'node:stream/promises'
import {isUtf8} from 'node:buffer'
import iconv from 'iconv-lite'
import yauzl from 'yauzl'
import yazl from 'yazl'

export type Files=Map<string,Buffer>
const ignored=/^(\.git|\.svn|\.idea|\.vscode|node_modules|target|dist|logs)$/i
const MB=1024*1024
export function safePart(name:string){
 if(!name||name.length>240||/[. ]$|[<>:"/\\|?*\x00-\x1f]|^(con|prn|aux|nul|com[1-9¹²³]|lpt[1-9¹²³])(\.|$)/i.test(name))throw Error('非法文件名或 Windows 保留名 '+name)
 return name
}
export function safePath(file:string){
 const parts=file.split('/')
 if(parts.length>50||file.length>1024)throw Error('路径过长 '+file)
 return parts.map(safePart)
}
export function decode(data:Buffer){
 const encoding=isUtf8(data)?'utf8':'gb18030'
 const text=iconv.decode(data,encoding,{stripBOM:false})
 if(text.includes('\ufffd')||text.includes('\0')||!data.equals(iconv.encode(text,encoding)))throw Error('文件编码无法安全往返，请转换为 UTF-8')
 return {text,encoding,encode(next:string){
 if(text===next)return data
 const result=iconv.encode(next.replace(/\r?\n/g,text.includes('\r\n')?'\r\n':'\n'),encoding)
 if(iconv.decode(result,encoding,{stripBOM:false}).replace(/\r/g,'')!==next.replace(/\r/g,''))throw Error('原编码无法表示新文字')
 return result
 }}
}

// 不将 ZIP 条目直接写入磁盘。按实际读取字节数和声明值双重限流，并拒绝链接。
export async function readTree(input:string,totalLimit=256*MB,fileLimit=32*MB):Promise<Files>{
 const files:Files=new Map(),names=new Set<string>()
 let count=0,size=0
 function accept(file:string,length:number){
 if(++count>30000||length>fileLimit||(size+=length)>totalLimit)throw Error('超出导入限制（3 万项、单文件或总容量）')
 const key=file.normalize().toLowerCase()
 if(names.has(key))throw Error('重名或大小写冲突 '+file)
 names.add(key)
 return !safePath(file).some(p=>ignored.test(p))
 }
 function walk(dir:string,prefix=''){
 for(const item of fs.readdirSync(dir,{withFileTypes:true})){
 const full=path.join(dir,item.name),file=prefix+item.name
 const stat=fs.lstatSync(full)
 if(stat.isSymbolicLink()||!(stat.isDirectory()||stat.isFile()))throw Error('禁止链接或特殊文件 '+file)
 if(!accept(file,stat.isFile()?stat.size:0))continue
 if(stat.isDirectory())walk(full,file+'/')
 else files.set(file,fs.readFileSync(full))
 }
 }
 const stat=fs.lstatSync(input)
 if(stat.isDirectory())walk(input)
 else{
 if(!stat.isFile()||stat.size>512*MB)throw Error('请选择普通目录或 512 MB 以内 ZIP')
 await new Promise<void>((resolve,reject)=>{
 yauzl.open(input,{lazyEntries:true,strictFileNames:true},(error,zip)=>{
 if(error||!zip)return reject(error)
 function stop(e:unknown){zip.close();reject(e)}
 zip.on('error',stop).on('end',resolve)
 zip.on('entry',entry=>{
 try{
 const file=entry.fileName.replace(/\/$/,'')
 if((entry.externalFileAttributes>>>16&0xf000)===0xa000||entry.isEncrypted()||entry.uncompressedSize>Math.max(MB,entry.compressedSize*250))throw Error('异常压缩比、加密或链接 '+file)
 if(!accept(file,entry.uncompressedSize)||file!==entry.fileName)return zip.readEntry()
 if(!entry.uncompressedSize){files.set(file,Buffer.alloc(0));return zip.readEntry()}
 zip.openReadStream(entry,(err,stream)=>{
 if(err||!stream)return stop(err)
 const chunks:Buffer[]=[]
 let length=0
 stream.on("error",stop).on("data",(chunk:Buffer)=>{
 if((length+=chunk.length)>entry.uncompressedSize)return stop(Error('异常文件长度 '+file))
 chunks.push(chunk)
 }).on("end",()=>{
 const data=Buffer.concat(chunks)
 if(crc32(data)!==entry.crc32)return stop(Error('ZIP 校验失败 '+file))
 files.set(file,data)
 zip.readEntry()
 })
 })
 }catch(e){stop(e)}
 })
 zip.readEntry()
 })
 })
 }
 return files
}
export async function writeZip(file:string,files:Files,compress=true){
 const zip=new yazl.ZipFile()
 for(const [name,data] of files){safePath(name);zip.addBuffer(data,name,{compress})}
 const pipe=pipeline(zip.outputStream,fs.createWriteStream(file,{flags:'wx'}))
 zip.end()
 await pipe
}
