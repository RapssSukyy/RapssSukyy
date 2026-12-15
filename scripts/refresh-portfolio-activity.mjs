import {writeFile,rename} from 'node:fs/promises';
const names=['mini-hadir-disini','ujian-java-script','belajar-laravel','ULTAH-ADEK','national-girlfriend-day','the-little-gift-of-september'];
const projects=[];
for(const name of names){
  const response=await fetch('https://api.github.com/repos/RapssSukyy/'+name,{headers:{Accept:'application/vnd.github+json',...(process.env.GITHUB_TOKEN?{Authorization:'Bearer '+process.env.GITHUB_TOKEN}:{})},signal:AbortSignal.timeout(15000)});
  if(!response.ok)throw Error('GitHub request failed for '+name+': '+response.status);
  const repo=await response.json();
  if(repo.private!==false||repo.full_name!=='RapssSukyy/'+name||repo.html_url!=='https://github.com/RapssSukyy/'+name||!Number.isFinite(Date.parse(repo.pushed_at)))throw Error('Invalid public metadata: '+name);
  projects.push({name,pushed_at:repo.pushed_at,html_url:repo.html_url});
}
const target=new URL('../docs/data/activity.json',import.meta.url);
const temporary=new URL('../docs/data/activity.json.tmp',import.meta.url);
await writeFile(temporary,JSON.stringify({updated_at:new Date().toISOString(),projects},null,2)+'\n');
await rename(temporary,target);
