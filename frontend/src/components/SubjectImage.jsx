import {useState} from 'react';
export default function SubjectImage({card,className=''}){
 const [failed,setFailed]=useState(null);
 return card.imageUrl&&failed!==card.imageUrl?<img className={className} src={card.imageUrl} alt={card.name} onError={()=>setFailed(card.imageUrl)}/>:<div className={`subject-placeholder ${className}`} role="img" aria-label={card.name}><span>{card.categoryId||'DRAFT WARS'}</span><strong>{card.name}</strong><small>Image unavailable</small></div>;
}
