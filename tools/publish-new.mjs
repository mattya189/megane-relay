// Explicit first-time setup only. Refuses every existing repository or remote.
import {execFileSync} from 'node:child_process'
import {existsSync} from 'node:fs'
const run=(bin,args)=>execFileSync(bin,args,{encoding:'utf8'}).trim()
const live=(bin,args)=>execFileSync(bin,args,{stdio:'inherit'})
const gh=(...a)=>run('gh',a)
const git=(...a)=>run('git',a)
const owner='mattya189', name='megane-relay', target=owner+'/'+name
if(process.argv[2]!=='--public')throw Error('Usage: npm run publish:new -- --public')
if(!existsSync('.git')||git('branch','--show-current')!=='main'||git('remote')||git('status','--porcelain'))throw Error('Run in a clean standalone clone on main, with no configured remotes.')
if(gh('api','user','--jq','.login')!==owner)throw Error('GitHub login must match '+owner)
for(const args of [['ci'],['run','validate:content'],['test'],['run','build']])live('npm',args)
live('gh',['repo','create',target,'--public','--source=.','--remote=origin','--description','メガネリレー｜3人交代制3D討伐アクション'])
if(gh('api','repos/'+target,'--jq','.full_name')!==target)throw Error('Repository check failed')
live('git',['push','--set-upstream','origin','main'])
live('gh',['api','--method','POST','repos/'+target+'/pages','-f','build_type=workflow','--silent'])
console.log('Watch deployment with gh run list -R '+target)
