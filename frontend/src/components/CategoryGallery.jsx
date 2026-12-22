import {useEffect,useState} from 'react';
import {api} from '../services/api';
import SubjectImage from './SubjectImage';
export default function CategoryGallery({onSelect}){
 const [categories,setCategories]=useState([]),[error,setError]=useState(false),[query,setQuery]=useState('');
 useEffect(()=>{api.get('/categories').then(({data})=>setCategories(data)).catch(()=>setError(true));},[]);
 if(error)return <p className="gallery-message">The draft collection is loading. You can still create a room above.</p>;
 const visible=categories.filter(c=>`${c.name} ${c.description}`.toLowerCase().includes(query.toLowerCase()));
 return <><label className="draft-search">Find your draft<input type="search" placeholder="Try cartoons, cricket or Indian food" value={query} onChange={e=>setQuery(e.target.value)}/></label><div className="category-grid">{visible.map((c)=><button className="category-tile" key={c.id} onClick={onSelect}><div className={`category-photo category-${c.id}`}><SubjectImage card={{...c,categoryId:c.id}}/><span>{c.cards.length} PICKS</span><b>↗</b></div><div className="category-title"><small>{String(categories.indexOf(c)+1).padStart(2,'0')}</small><h3>{c.name}</h3></div><p>{c.description}</p></button>)}</div>{!visible.length&&<p className="gallery-message">No drafts match that search. Try another theme.</p>}</>;
}

