import {useState} from 'react';
import SubjectImage from './SubjectImage';
export default function DraftPicker({categories,host,selected,onSelect}){
 const [query,setQuery]=useState('');
 const choices=[{id:'random',name:'Leave it to chance',description:'One random category. All the possibilities.'},...categories];
 const visible=choices.filter(c=>`${c.name} ${c.description}`.toLowerCase().includes(query.toLowerCase()));
 return <><label className="draft-search">Find your draft<input type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search all draft themes"/></label><div className="lobby-categories">{visible.map(c=><button disabled={!host} aria-pressed={selected===c.id} className={`lobby-category ${selected===c.id?'selected':''}`} key={c.id} onClick={()=>onSelect(c.id)}>{c.id==='random'?<div className="random-art">?</div>:<SubjectImage card={{...c,categoryId:c.id}} className={`category-${c.id}`}/>}<div><h3>{c.name}</h3><p>{c.description}</p><small>{c.cards?`${c.cards.length} CARDS`:'RANDOM DRAFT'}</small></div><span>{selected===c.id?'●':'○'}</span></button>)}</div>{!visible.length&&<p className="gallery-message">No matching drafts. Try another theme.</p>}</>;
}

