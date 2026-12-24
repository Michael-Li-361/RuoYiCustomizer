import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import test from 'node:test'
import iconv from 'iconv-lite'
import {base} from '../core/config'
import {destination,plan,publish,type Plan} from '../core/engine'
import {decode,readTree,safePath,writeZip} from '../core/files'
import {patchYaml} from '../core/backend'
import {identify,pom,scan} from '../core/scan'
import {maven,move,naming,references} from '../core/rename'
import {config,decodeTemplate,encodeTemplate,preset,restoreDraft} from '../core/templates'
import {themeCss} from '../core/theme'
import {resources} from '../core/images'

const toFiles=(files:Record<string,string>)=>new Map(Object.entries(files).map(([name,text])=>[name,Buffer.from(text)]))
const rootPom='<project><groupId>com.ruoyi</groupId><artifactId>ruoyi</artifactId><version>3.9.3</version><modules><module>ruoyi-admin</module></modules><properties><java.version>1.8</java.version><spring-boot.version>2.5.15</spring-boot.version><ruoyi.version>  3.9.3  </ruoyi.version></properties><dependencyManagement><dependencies><dependency><groupId>com.ruoyi</groupId><artifactId>ruoyi-admin</artifactId><version>${ruoyi.version}</version></dependency></dependencies></dependencyManagement></project>'
const appPath='ruoyi-admin/src/main/java/com/ruoyi/RuoYiApplication.java'
const original=toFiles({
 'pom.xml':rootPom,
 'ruoyi-admin/pom.xml':'<project><parent><groupId>com.ruoyi</groupId><artifactId>ruoyi</artifactId><version>3.9.3</version></parent><artifactId>ruoyi-admin</artifactId><build><mainClass>com.ruoyi.RuoYiApplication</mainClass></build></project>',
 'ruoyi-admin/src/main/resources/application.yml':'ruoyi:\n  name: 若依\n  version: 3.9.3\nserver:\n  port: 8080\n',
 [appPath]:'package com.ruoyi;\n@SpringBootApplication\npublic class RuoYiApplication { public static void main(String[] args) {} }',
 'ruoyi-admin/src/main/java/com/ruoyi/config/RuoYiConfig.java':'package com.ruoyi.config;\n@ConfigurationProperties("ruoyi")\npublic class RuoYiConfig { private String captchaType; }',
 'ruoyi-admin/src/main/resources/mapper/Mapper.xml':'<mapper namespace="com.ruoyi.service.Service"><resultMap type="com.ruoyi.domain.Record"/></mapper>',
})

async function withTemp(run:(dir:string)=>Promise<void>){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'ruoyi-test-'))
 try{await run(dir)}
 finally{fs.rmSync(dir,{recursive:true,force:true})}
}

test('按内容识别无关文件名的 ZIP，并生成自定义启动类及 Maven 坐标',()=>withTemp(async dir=>{
 const input=path.join(dir,'snapshot.zip')
 await writeZip(input,original)
 const originalZip=fs.readFileSync(input)
 const source=(await scan([input])).back!
 assert.equal(source.info.application,'RuoYiApplication')
 const settings={...base,front:false,pkg:'com.zcdl.powergrid',group:'com.zcdl.powergrid',artifact:'power-grid',prefix:'powergrid',brand:'PowerGrid',version:'1.0.0',application:'ServerMain',port:'8088',project:'result',merged:true,zip:true}
 const output=await plan([input],dir,settings)
 assert.equal(identify(output.files,'back').application,'ServerMain')
 assert.equal(pom(output.files.get('pom.xml')!).properties['power-grid.version'],'1.0.0')
 assert.match(output.files.get('pom.xml')!.toString(),/<power-grid.version>  1\.0\.0  <\/power-grid.version>/)
 assert.match(output.files.get('powergrid-admin/pom.xml')!.toString(),/<mainClass>com\.zcdl\.powergrid\.ServerMain<\/mainClass>/)
 await publish(output,settings,'测试报告')
 assert.deepEqual(fs.readFileSync(input),originalZip)
 assert.match(fs.readFileSync(path.join(output.dir,'powergrid-admin/src/main/resources/application.yml'),'utf8'),/port: 8088/)
 assert.ok((await readTree(output.dir+'.zip')).has('修改报告.md'))
 await assert.rejects(plan([input],dir,settings),/目标已存在/)
}))

test('按 Java 注解识别入口，跳过注释与字符串中的同名标识',()=>{
 const files=toFiles({
   'ruoyi-admin/src/main/java/com/ruoyi/Notes.java':
     'package com.ruoyi;\n/* @SpringBootApplication */\n// @SpringBootApplication\npublic class Notes { String info="@SpringBootApplication"; public static void main(String[] args) {} }'
 })
 for(const [name,data] of original)files.set(name,data)
 assert.equal(identify(files,'back').application,'RuoYiApplication')
 files.set('ruoyi-admin/src/main/java/com/ruoyi/Other.java',
   Buffer.from('package com.ruoyi;\n@org.springframework.boot.autoconfigure.SpringBootApplication\npublic class Other {}'))
 assert.equal(identify(files,'back').application,'RuoYiApplication')
 files.set('ruoyi-admin/src/main/java/com/ruoyi/Launcher.java',
   Buffer.from('package com.ruoyi;\n@SpringBootApplication\npublic class Launcher { static public void main(String... args) {} }'))
 assert.throws(()=>identify(files,'back'),/多个 Spring Boot/)
 const adminPom=files.get('ruoyi-admin/pom.xml')!.toString()
 const plugin='<plugins><plugin><artifactId>spring-boot-maven-plugin</artifactId><configuration><mainClass>com.ruoyi.Launcher</mainClass></configuration></plugin></plugins>'
 files.set('ruoyi-admin/pom.xml',Buffer.from(adminPom.replace('</build>',plugin+'</build>')))
 assert.equal(identify(files,'back').application,'Launcher')
 const execution='<execution><goals><goal>repackage</goal></goals><configuration><mainClass>com.ruoyi.RuoYiApplication</mainClass></configuration></execution>'
 const configured=plugin.replace('</plugin>','<executions>'+execution+'</executions></plugin>')
 files.set('ruoyi-admin/pom.xml',Buffer.from(adminPom.replace('</build>',configured+'</build>')))
 assert.equal(identify(files,'back').application,'RuoYiApplication')
 const conflicting=configured.replace('</executions>',execution.replace('RuoYiApplication','Launcher')+'</executions>')
 files.set('ruoyi-admin/pom.xml',Buffer.from(adminPom.replace('</build>',conflicting+'</build>')))
 assert.throws(()=>identify(files,'back'),/多个 Spring Boot/)
})

test('打包入口解析父模块属性与子模块覆盖，迁移后仍能识别',()=>withTemp(async dir=>{
 const files=new Map(original)
 files.set(appPath.replace('RuoYiApplication','Other'),Buffer.from(original.get(appPath)!.toString().replace('RuoYiApplication','Other')))
 const properties='<ruoyi.start-class>${ruoyi.entry.name}</ruoyi.start-class><ruoyi.entry.name>com.ruoyi.Other</ruoyi.entry.name>'
 files.set('pom.xml',Buffer.from(rootPom.replace('</properties>',properties+'</properties>')))
 const plugin='<plugins><plugin><artifactId>spring-boot-maven-plugin</artifactId><executions><execution><goals><goal>repackage</goal></goals><configuration><mainClass>${ruoyi.start-class}</mainClass></configuration></execution></executions></plugin></plugins>'
 const launch='<configuration><arguments><argument>--logging.file.name=${ruoyi.profile}/application.log</argument><argument>--label=${ruoyi.entry.name}</argument></arguments></configuration>'
 const admin=original.get('ruoyi-admin/pom.xml')!.toString().replace(/<mainClass>.*?<\/mainClass>/,plugin.replace('<executions>',launch+'<executions>'))
 const yamlPath='ruoyi-admin/src/main/resources/application.yml'
 files.set(yamlPath,Buffer.from(files.get(yamlPath)!.toString().replace('  version:', '  profile: /tmp/sample\n  version:')))
 files.set('ruoyi-admin/pom.xml',Buffer.from(admin))
 assert.equal(identify(files,'back').application,'Other')
 const override='<properties><ruoyi.entry.name><![CDATA[com.ruoyi.RuoYiApplication]]></ruoyi.entry.name></properties>'
 files.set('ruoyi-admin/pom.xml',Buffer.from(admin.replace('<build>',override+'<build>')))
 assert.equal(identify(files,'back').application,'RuoYiApplication')
 const input=path.join(dir,'properties.zip')
 await writeZip(input,files)
 const output=await plan([input],dir,{...base,project:'grid',front:false,merged:true,pkg:'org.grid',config:'grid',application:'GridMain'})
 assert.equal(identify(output.files,'back').application,'GridMain')
 assert.equal(pom(output.files.get('pom.xml')!).properties['ruoyi.entry.name'],'org.grid.Other')
 const migrated=output.files.get('ruoyi-admin/pom.xml')!.toString()
 assert.ok(migrated.includes('<mainClass>${ruoyi.start-class}</mainClass>'))
 assert.ok(migrated.includes('--logging.file.name=${grid.profile}/application.log'))
 assert.ok(migrated.includes('--label=${ruoyi.entry.name}'))
 assert.ok(migrated.includes('<![CDATA[org.grid.GridMain]]>'))
 for(const value of ['${missing}','${ruoyi.entry.name}']){
   files.set('ruoyi-admin/pom.xml',Buffer.from(admin.replace('<build>',override.replace('com.ruoyi.RuoYiApplication',value)+'<build>')))
   assert.throws(()=>identify(files,'back'),/多个 Spring Boot/)
 }
}))

test('入口参数支持 Java 8 注解、嵌套注解和可变参数',()=>{
 const files=new Map(original)
 for(const argument of ['@NotNull String[] args','final @javax.validation.Valid String... args','@Rule(value=@Inner()) String @Marker [] 参数']){
   files.set(appPath,Buffer.from(original.get(appPath)!.toString().replace('String[] args',argument)))
   assert.equal(identify(files,'back').application,'RuoYiApplication')
 }
})

test('Maven 启动参数保留 profile 属性并拒绝新前缀的同名属性',()=>withTemp(async dir=>{
 const files=new Map(original)
 const yamlPath='ruoyi-admin/src/main/resources/application.yml'
 files.set(yamlPath,Buffer.from(files.get(yamlPath)!.toString().replace('  version:', '  profile: /spring-path\n  version:')))
 const adminPath='ruoyi-admin/pom.xml'
 const plugin='<plugins><plugin><artifactId>spring-boot-maven-plugin</artifactId><configuration><arguments><argument>--logging.file.name=${ruoyi.profile}/app.log</argument></arguments></configuration></plugin></plugins>'
 const admin=files.get(adminPath)!.toString().replace(/<mainClass>.*?<\/mainClass>/,plugin)
 files.set(adminPath,Buffer.from(admin))
 const setting={...base,project:'grid',front:false,merged:true,config:'grid'}
 const profile=(key:string)=>'<profiles><profile><id>local</id><activation><activeByDefault>true</activeByDefault></activation><properties><'+key+'>/maven-path</'+key+'></properties></profile></profiles>'
 for(const path of ['pom.xml',adminPath]){
   const declared=files.get(path)!
   files.set(path,Buffer.from(declared.toString().replace('</project>',profile('ruoyi.profile')+'</project>')))
   const input=path===adminPath?dir+'/admin.zip':dir+'/parent.zip'
   await writeZip(input,files)
   const result=await plan([input],dir,setting)
   assert.ok(result.files.get(adminPath)!.toString().includes('${ruoyi.profile}/app.log'))
   files.set(path,declared)
 }
 for(const [index,xml] of [profile('grid.profile'),'<properties><grid.profile>/maven-path</grid.profile></properties>'].entries()){
   files.set(adminPath,Buffer.from(admin.replace('</project>',xml+'</project>')))
   const input=dir+'/conflict-'+index+'.zip'
   await writeZip(input,files)
   await assert.rejects(plan([input],dir,setting),/Maven 属性冲突 grid\.profile/)
 }
 const commented='<arguments><!-- <argument>--logging.file.name=${ruoyi.profile}/app.log</argument> --></arguments>'
 files.set(adminPath,Buffer.from(admin.replace(/<arguments>.*?<\/arguments>/,commented).replace('</project>',profile('grid.profile')+'</project>')))
 const commentedInput=dir+'/commented.zip'
 await writeZip(commentedInput,files)
 const result=await plan([commentedInput],dir,setting)
 assert.ok(result.files.get(adminPath)!.toString().includes(commented))
}))

test('重命名 Maven 版本属性后，Spring 可使用腾出的前缀',()=>withTemp(async dir=>{
 const files=new Map(original)
 const yamlPath='ruoyi-admin/src/main/resources/application.yml'
 files.set(yamlPath,Buffer.from(files.get(yamlPath)!.toString().replace(/^ruoyi:/,'stock:')))
 const configPath='ruoyi-admin/src/main/java/com/ruoyi/config/RuoYiConfig.java'
 files.set(configPath,Buffer.from(files.get(configPath)!.toString().replace('Properties("ruoyi")','Properties("stock")')))
 const adminPath='ruoyi-admin/pom.xml'
 const plugin='<plugins><plugin><artifactId>spring-boot-maven-plugin</artifactId><configuration><jvmArguments>-Dtest.version=${stock.version}</jvmArguments></configuration></plugin></plugins>'
 const admin=files.get(adminPath)!.toString().replace(/<mainClass>.*?<\/mainClass>/,plugin)
 files.set(adminPath,Buffer.from(admin))
 const input=dir+'/version.zip'
 await writeZip(input,files)
 const setting={...base,project:'grid',front:false,merged:true,config:'ruoyi',artifact:'grid'}
 const result=await plan([input],dir,setting)
 assert.equal(pom(result.files.get('pom.xml')!).properties['ruoyi.version'],undefined)
 assert.equal(pom(result.files.get('pom.xml')!).properties['grid.version'],'3.9.3')
 assert.ok(result.files.get(adminPath)!.toString().includes('-Dtest.version=${ruoyi.version}'))
 await assert.rejects(plan([input],dir,{...setting,config:'grid'}),/Maven 属性冲突 grid\.version/)
 files.set('.mvn/maven.config',Buffer.from('# -Dstock.version=ignored\n-Druoyi.version=override\n'))
 const overridden=dir+'/version-override.zip'
 await writeZip(overridden,files)
 await assert.rejects(plan([overridden],dir,setting),/Maven 属性冲突 ruoyi\.version/)
 files.set('.mvn/maven.config',Buffer.from('--define\nstock.version=override\n'))
 const sourceOverride=dir+'/source-override.zip'
 await writeZip(sourceOverride,files)
 const keepsSource=await plan([sourceOverride],dir,setting)
 assert.ok(keepsSource.files.get(adminPath)!.toString().includes('-Dtest.version=${stock.version}'))
 assert.deepEqual(keepsSource.files.get('.mvn/maven.config'),files.get('.mvn/maven.config'))
}))

test('按原始编码回写文本并保留 YAML 注释',()=>{
 const original=iconv.encode('# 中文说明\r\nserver:\r\n  port: 8080 # 端口\r\n','gb18030')
 const input=decode(original)
 assert.equal(input.encoding,'gb18030')
 assert.equal(iconv.decode(input.encode(patchYaml(input.text,{'server.port':8088})),'gb18030'),'# 中文说明\r\nserver:\r\n  port: 8088 # 端口\r\n')
})

test('迁移 Java 物理目录和 XML 引用，保留第三方 Maven 依赖',()=>{
 const input=identify(original,'back')
 const settings={...base,pkg:'com.ruoyi.sample',group:'com.sample',prefix:'sample',brand:'Sample'}
 const names=naming(input,settings)
 assert.equal(move(appPath,input,names),'sample-admin/src/main/java/com/ruoyi/sample/SampleApplication.java')
 const mapper=original.get('ruoyi-admin/src/main/resources/mapper/Mapper.xml')!.toString()
 assert.match(references('Mapper.xml',mapper,input,names,settings),/namespace="com\.ruoyi\.sample\.service\.Service"/)
 const external='<dependency><groupId>org.external</groupId><artifactId>ruoyi-admin</artifactId><version>3.9.3</version></dependency>'
 assert.equal(maven(external,'pom.xml',input,names,settings),external)
 const mainClass='<mainClass>\r\n  com.ruoyi.RuoYiApplication\r\n</mainClass>'
 assert.equal(references('pom.xml',mainClass,input,names,settings),
   '<mainClass>\r\n  com.ruoyi.sample.SampleApplication\r\n</mainClass>')
 const cdata='<mainClass>\n  <![CDATA[com.ruoyi.RuoYiApplication]]>\n</mainClass>'
 assert.equal(references('pom.xml',cdata,input,names,settings),
   '<mainClass>\n  <![CDATA[com.ruoyi.sample.SampleApplication]]>\n</mainClass>')
 assert.throws(()=>naming(input,{...settings,pkg:'com.class'}),/Java 标识符/)
 assert.throws(()=>naming(input,{...settings,artifact:'sample-admin'}),/重复/)
})

test('导入导出模板，生成独立主题，拒绝无效字段和图像',async()=>{
 const settings={...preset(1),title:'智慧电力管理平台'}
 assert.deepEqual(decodeTemplate(encodeTemplate(settings)),settings)
 assert.ok(themeCss(settings).includes(settings.primary))
 assert.throws(()=>config({...settings,unexpected:true}),/不支持的字段/)
 await assert.rejects(resources({...settings,logo:'data:image/png;base64,AAAA'}))
})

test('旧草稿保留兼容字段，修正双大括号后可再次保存',()=>{
 const draft={...base,project:'legacy',description:'示例 {{'}
 const {settings,notice}=restoreDraft(draft)
 assert.equal(settings.project,'legacy')
 assert.equal(settings.description,'示例 ｛｛')
 assert.match(notice,/description/)
 assert.deepEqual(config(settings),settings)
 assert.throws(()=>decodeTemplate(JSON.stringify({schema:1,settings:draft})),/插值/)
 assert.equal(restoreDraft(null).settings.project,base.project)
})

test('模板 ZIP 在项目单文件上限之外可完成容量往返',()=>withTemp(async dir=>{
 const file=path.join(dir,'template.zip')
 const entry=Buffer.alloc(33*1024*1024,0x20)
 await writeZip(file,new Map([['template.json',entry]]),false)
 await assert.rejects(readTree(file),/超出导入限制/)
 assert.deepEqual((await readTree(file,72*1024*1024,72*1024*1024)).get('template.json'),entry)
}))

test('拒绝路径重叠、Windows 保留路径和无法识别的工程',()=>withTemp(async dir=>{
 const source=path.join(dir,'输入 源码')
 const output=path.join(source,'多层 Output')
 fs.mkdirSync(output,{recursive:true})
 fs.writeFileSync(path.join(source,'说明.txt'),'样本')
 assert.throws(()=>destination([source],output,{...base,project:'result'}),/路径重叠/)
 assert.throws(()=>safePath('images/nul.png'),/保留名/)
 assert.throws(()=>safePath('../output'),/非法文件名/)
 await assert.rejects(scan([source]),/未识别/)
 const damaged=path.join(dir,'damaged.zip')
 fs.writeFileSync(damaged,'invalid')
 await assert.rejects(scan([damaged]))
 const partial=new Map(original)
 partial.delete('ruoyi-admin/pom.xml')
 assert.throws(()=>identify(partial,'back'),/缺少/)
 assert.throws(()=>identify(new Map(),'front'),/缺少 package.json/)
}))

test('取消、目标冲突与写入失败都清除暂存资源',()=>withTemp(async dir=>{
 const output={dir:path.join(dir,'result'),files:toFiles({'file.txt':'文件'})} as Plan
 await assert.rejects(publish(output,base,'',()=>true),/已取消/)
 assert.deepEqual(fs.readdirSync(dir),[])
 const invalid={...output,files:toFiles({'file.txt':'文件','file.txt/child.txt':'冲突'})}
 await assert.rejects(publish(invalid,base,''))
 assert.deepEqual(fs.readdirSync(dir),[])
 fs.writeFileSync(output.dir+'.zip','既有文件')
 await assert.rejects(publish(output,{...base,zip:true},''))
 assert.deepEqual(fs.readdirSync(dir),['result.zip'])
 assert.equal(fs.readFileSync(output.dir+'.zip','utf8'),'既有文件')
}))

test('只迁移 Java 包时可独立保留原 Maven groupId',()=>withTemp(async dir=>{
 const input=path.join(dir,'input.zip')
 await writeZip(input,original)
 const settings={...base,front:false,pkg:'org.example.grid',project:'only-package',merged:true}
 const result=await plan([input],dir,settings)
 const source=identify(result.files,'back')
 assert.equal(source.pkg,settings.pkg)
 assert.equal(source.group,'com.ruoyi')
}))
