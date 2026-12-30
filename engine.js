// Shared interaction engine, independent of any media adapter. No dependencies.
export const uid=()=>globalThis.crypto?.randomUUID?.()??Date.now().toString(36)+Math.random().toString(36).slice(2);
export const copy=x=>structuredClone(x);
export const TYPES={quiz:{name:'سؤال تفاعلي',icon:'؟'},hint:{name:'معلومة وتلميح',icon:'✦'},hotspot:{name:'نقطة تفاعلية',icon:'◎'},branch:{name:'مسار متفرع',icon:'↪'},checklist:{name:'قائمة إنجاز',icon:'☑'},order:{name:'ترتيب خطوات',icon:'≋'},challenge:{name:'تحدي تعليمي',icon:'☆'}};
export function makeInteraction(type,at=0){return {id:uid(),type,title:TYPES[type]?.name??'تفاعل',body:'',at,enabled:true,options:[],correct:0,feedback:'',x:50,y:50,targets:[]}}
export function saveTemplate(library,interaction,name){let {id,at,enabled,...props}=copy(interaction);let t={...props,id:uid(),name,version:1};library.push(t);return t}
export function instantiate(template,at){let {id,name,version,...data}=copy(template);return {...data,id:uid(),templateId:id,templateVersion:version,at,enabled:true}}
export function nextVersion(library,t,patch){let next={...copy(t),...copy(patch),id:uid(),version:t.version+1,priorId:t.id};library.push(next);return next}
export function due(items,position,answered,previous=-1){return items.filter(i=>i.enabled&&!answered[i.id]&&i.at<=position&&i.at>previous).sort((a,b)=>a.at-b.at)}
export function grade(i,a){if(i.type==='quiz')return Number(a)===i.correct;if(i.type==='order')return a.join('\u001f')===i.options.join('\u001f');return null}
export function validState(s){return s&&s.schema===1&&Array.isArray(s.courses)&&s.courses.length>0&&Array.isArray(s.library)&&s.courses.every(c=>typeof c.id==='string'&&typeof c.name==='string'&&Array.isArray(c.lessons)&&c.lessons.every(l=>typeof l.id==='string'&&typeof l.title==='string'&&['video','pdf','pptx','docx','xlsx','csv','slide','hls'].includes(l.type)&&Array.isArray(l.interactions)&&l.interactions.every(i=>TYPES[i.type]&&typeof i.id==='string'&&Number.isFinite(i.at)&&i.at>=0&&Array.isArray(i.options))))}
