/* HiAnime public catalog protocol. Matching remains exact; no browser verification is automated. */
'use strict';
const BASE='https://hianime.fm';
const TITLE_ORIGINS=new Set([BASE,'https://hianime.at']);
const clean=s=>String(s||'').replace(/&amp;/g,'&').replace(/&#0?39;|&apos;/g,"'").replace(/&quot;/g,'"').replace(/<[^>]*>/g,'').trim();
const {load}=require('cheerio');
const matching=require('./provider-title-match'),{norm}=matching;
function attributes(tag){return Object.fromEntries([...tag.matchAll(/([\w-]+)\s*=\s*(["'])(.*?)\2/gs)].map(m=>[m[1].toLowerCase(),clean(m[3])]));}
function siteUrl(value){const u=new URL(value,BASE);if(!TITLE_ORIGINS.has(u.origin)||u.username||u.password)throw Error('Unexpected HiAnime navigation');u.host=new URL(BASE).host;return u.href;}
function titles(html){return [...html.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/gi)].map(m=>{const a=attributes(m[1]);if(!a.href?.includes('/watch/'))return null;try{return {url:siteUrl(a.href),title:a.title||clean(m[2]),jp:a['data-jname'],alt:/-\d+(?:st|nd|rd|th)-cour-\d+$/.test(new URL(a.href,BASE).pathname)?new URL(a.href,BASE).pathname.replace(/^\/watch\//,'').replace(/-\d+$/,'').replace(/-/g,' ').replace(/\b(\d+)(?:st|nd|rd|th) cour\b/ig,'part $1'):undefined,id:a['data-id']||new URL(a.href,BASE).pathname.match(/-(\d+)$/)?.[1]};}catch{return null;}}).filter(Boolean);}
function chooseTitle(items,title,season,aliases=[],format,count){const hit=matching.chooseTitle(items,title,season,aliases,format,count,{label:'HiAnime'});if(!hit||!/^\d+$/.test(hit.id||''))throw Error('HiAnime could not find one exact title/season match');return {...hit,url:siteUrl(hit.url)};}
function episodes(html){return [...html.matchAll(/<a\b([^>]*)>/gi)].map(m=>attributes(m[1])).filter(a=>a.class?.split(/\s+/).includes('ep-item')&&/^\d+$/.test(a['data-id']||'')).map(a=>({id:a['data-id'],number:Number(a['data-number'])}));}
function chooseEpisode(items,number,request,seasonal){const target=seasonal||request.seasonNumber<=1?number:Number(request.absoluteEpisodeNum);if(!Number.isInteger(target)||target<1)throw Error('HiAnime requires exact season/absolute episode mapping');const matches=items.filter(e=>e.number===target);if(matches.length!==1)throw Error('HiAnime does not list this episode');return matches[0];}
function embeds(html,audio){const items=[...html.matchAll(/<div\b([^>]*)>/gi)].map(m=>attributes(m[1])).filter(a=>a.class?.split(/\s+/).includes('server-item')&&a['data-type']===audio);return [...new Set(items.map(a=>{try{const u=new URL(Buffer.from(a['data-hash']||'','base64').toString());return u.protocol==='https:'&&!u.username&&!u.password?u.href:null;}catch{return null;}}).filter(Boolean))].slice(0,3);}
async function verifyDuplicate(read,error,request){
 const {candidates}=error,year=Number(request.catalogYear),count=Number(request.episodeCount),format=matching.formatKey(request.mediaFormat);
 if(!Array.isArray(candidates)||candidates.length>4||!Number.isInteger(year)||year<1900||year>2200||!Number.isInteger(count)||count<1||count>3000||!format)throw error;
 const checked=await Promise.all(candidates.map(async candidate=>{
  const url=new URL(siteUrl(candidate.url));
  if(!/^\/watch\/[\w-]+-\d+\/?$/.test(url.pathname)||!/^\d+$/.test(candidate.id))throw error;
  const $=load(await read(url.origin+url.pathname.slice('/watch'.length)));
  const detail=$('.anisc-detail').first(),heading=detail.find('.film-name').first();
  const names=[candidate.title,candidate.jp,candidate.alt].filter(Boolean).map(matching.titleKey);
  if(![heading.text().trim(),heading.attr('data-jname')].some(name=>name&&names.includes(matching.titleKey(name))))throw error;
  const aired=detail.closest('.anis-content').find('.anisc-info .item').filter((_,item)=>$(item).find('.item-head').text().trim()==='Aired:').find('.name').first().text();
  const actualYear=Number(aired.split(/\s+to\s+/i)[0].match(/\b(?:19|20|21)\d{2}\b/)?.[0]);
  const stats=detail.find('.film-stats').first();
  const actualFormat=stats.find('.item').map((_,item)=>matching.formatKey($(item).text())).get().find(Boolean);
  const actualCount=Number(stats.find('.tick-eps').first().text().trim());
  if(!actualYear||!actualFormat||!Number.isInteger(actualCount)||actualCount<1)throw error;
  return actualYear===year&&actualFormat===format&&actualCount===count;
 }));
 const matches=candidates.filter((_,index)=>checked[index]);
 if(matches.length!==1)throw error;
 return matches[0];
}
async function metadata(read,title,episode,audio,request={}){const season=request.seasonNumber??1;if(!Number.isInteger(season)||season<1)throw Error('HiAnime specials require a separately matched title');let match;const aliases=matching.aliases(request,title);const broad=title.split(/[:–—]/)[0].trim();const queries=[...new Set([title,broad,...aliases])].slice(0,4);for(const query of queries){const page=await read(BASE+'/browse?keyword='+encodeURIComponent(query));try{match=chooseTitle(titles(page),title,season,aliases,request.mediaFormat,request.episodeCount);}
 catch(error){
  if(error.code==='AMBIGUOUS_TITLE'){
   const selected=await verifyDuplicate(read,error,request);
   match=chooseTitle([selected],title,season,aliases,request.mediaFormat,request.episodeCount);
  }else if(!/could not find one exact/.test(error.message))throw error;
 }
 if(match)break;
 }if(!match){if(request.catalogOnly)return {episodes:[]};throw Error('HiAnime could not find an exact title/season match');}const listing=JSON.parse(await read(BASE+'/api/theme/episode/list/'+match.id));if(!listing.status)throw Error('HiAnime episode list unavailable');const listed=matching.boundEpisodes(episodes(listing.html||''),match,request.episodeCount,'HiAnime');if(request.catalogOnly){if(season>1&&!match.seasonal)throw Error('HiAnime needs an exact season title to list episodes');return {episodes:listed.map(e=>e.number)};}const selected=chooseEpisode(listed,episode,{...request,seasonNumber:season},match.seasonal);const servers=JSON.parse(await read(BASE+'/api/theme/episode/servers?episodeId='+selected.id));if(!servers.status)throw Error('HiAnime servers unavailable');const links=embeds(servers.html||'',audio);if(!links.length)throw Error('HiAnime does not have the requested audio for this episode');return links;}
module.exports={BASE,norm,titles,chooseTitle,episodes,chooseEpisode,embeds,metadata};
